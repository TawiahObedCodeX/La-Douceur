import { randomUUID } from "crypto";
import { db } from "@/lib/db";
import { DEFAULT_SETTINGS, getSettings } from "@/lib/settings";
import type { JsonValue } from "@/lib/types";
import {
  DEFAULT_CHATBOT_CONFIG,
  type ChatbotConfig,
  type ChatbotFaq,
  type ChatbotFeedbackEntry,
} from "@/lib/chatbot/types";

const MAX_FEEDBACK_ENTRIES = 300;

type GeneralContent = Record<string, JsonValue> & {
  chatbot?: JsonValue;
  chatbotFeedback?: JsonValue;
};

function cleanText(value: unknown, fallback: string, maxLength: number, minLength = 1) {
  if (typeof value !== "string") return fallback;
  const text = value.trim().slice(0, maxLength);
  return text.length >= minLength ? text : fallback;
}

function cleanList(
  value: unknown,
  fallback: string[],
  maxItems: number,
  maxLength: number,
  minLength = 1,
) {
  if (!Array.isArray(value)) return fallback;
  const list = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, maxLength))
    .filter((item) => item.length >= minLength)
    .slice(0, maxItems);
  return list.length > 0 ? list : fallback;
}

function cleanFaqs(value: unknown): ChatbotFaq[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is ChatbotFaq =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as ChatbotFaq).question === "string" &&
        typeof (item as ChatbotFaq).answer === "string",
    )
    .map((item) => ({
      question: item.question.trim().slice(0, 200),
      answer: item.answer.trim().slice(0, 1200),
    }))
    .filter((item) => item.question.length >= 2 && item.answer.length >= 2)
    .slice(0, 12);
}

/** Accepts only known, bounded fields from the settings JSON blob. */
export function parseChatbotConfig(value: unknown): ChatbotConfig {
  const input = (value && typeof value === "object" ? value : {}) as Partial<ChatbotConfig>;
  return {
    enabled: typeof input.enabled === "boolean" ? input.enabled : DEFAULT_CHATBOT_CONFIG.enabled,
    welcomeMessage: cleanText(input.welcomeMessage, DEFAULT_CHATBOT_CONFIG.welcomeMessage, 600, 10),
    suggestedQuestions: cleanList(
      input.suggestedQuestions,
      DEFAULT_CHATBOT_CONFIG.suggestedQuestions,
      6,
      80,
      2,
    ),
    availabilityMessage: cleanText(
      input.availabilityMessage,
      DEFAULT_CHATBOT_CONFIG.availabilityMessage,
      500,
      10,
    ),
    faqs: cleanFaqs(input.faqs),
  };
}

export function parseChatbotFeedback(value: unknown): ChatbotFeedbackEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is ChatbotFeedbackEntry =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as ChatbotFeedbackEntry).id === "string" &&
        typeof (item as ChatbotFeedbackEntry).helpful === "boolean" &&
        typeof (item as ChatbotFeedbackEntry).createdAt === "string",
    )
    .map((item) => ({
      id: item.id,
      helpful: item.helpful,
      topic: typeof item.topic === "string" ? item.topic.slice(0, 120) : null,
      note: typeof item.note === "string" ? item.note.slice(0, 300) : null,
      createdAt: item.createdAt,
    }))
    .slice(-MAX_FEEDBACK_ENTRIES);
}

export function isChatbotEnvEnabled() {
  return process.env.CHATBOT_ENABLED !== "false";
}

export async function getChatbotConfig() {
  const settings = await getSettings();
  const generalContent = (settings.generalContent ?? {}) as GeneralContent;
  return parseChatbotConfig(generalContent.chatbot);
}

export async function writeChatbotConfig(config: ChatbotConfig) {
  const current = await db.orm.public.StoreSettings.first();
  const currentContent = (current?.generalContent ?? {}) as GeneralContent;
  const generalContent = { ...currentContent, chatbot: config as unknown as JsonValue };
  const id = current?.id ?? "store-settings";

  await db.orm.public.StoreSettings.upsert({
    create: {
      id,
      businessName: current?.businessName ?? DEFAULT_SETTINGS.businessName,
      currency: current?.currency ?? DEFAULT_SETTINGS.currency,
      generalContent,
    },
    update: { generalContent },
    conflictOn: { id },
  });
}

export async function getChatbotFeedback() {
  const settings = await getSettings();
  const generalContent = (settings.generalContent ?? {}) as GeneralContent;
  return parseChatbotFeedback(generalContent.chatbotFeedback);
}

export async function appendChatbotFeedback(input: {
  helpful: boolean;
  topic?: string | null;
  note?: string | null;
}) {
  const current = await db.orm.public.StoreSettings.first();
  const currentContent = (current?.generalContent ?? {}) as GeneralContent;
  const existing = parseChatbotFeedback(currentContent.chatbotFeedback);
  const entry: ChatbotFeedbackEntry = {
    id: randomUUID(),
    helpful: input.helpful,
    topic: input.topic?.trim().slice(0, 120) || null,
    note: input.note?.trim().slice(0, 300) || null,
    createdAt: new Date().toISOString(),
  };
  const chatbotFeedback = [...existing, entry].slice(-MAX_FEEDBACK_ENTRIES);
  const generalContent = {
    ...currentContent,
    chatbotFeedback: chatbotFeedback as unknown as JsonValue,
  };
  const id = current?.id ?? "store-settings";

  await db.orm.public.StoreSettings.upsert({
    create: {
      id,
      businessName: current?.businessName ?? DEFAULT_SETTINGS.businessName,
      currency: current?.currency ?? DEFAULT_SETTINGS.currency,
      generalContent,
    },
    update: { generalContent },
    conflictOn: { id },
  });

  return entry;
}
