import { ApiError } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { buildKnowledgeContext } from "@/lib/chatbot/context-retrieval";
import { buildSystemPrompt } from "@/lib/chatbot/system-prompt";
import { createProvider, getProviderStatus, type ProviderMessage } from "@/lib/chatbot/provider";
import { executeTool, createBusinessTools, TOOL_DEFINITIONS } from "@/lib/chatbot/business-tools";
import { respondWithFallback } from "@/lib/chatbot/fallback";
import { classifyMessage, isPromptInjection, refusalFor, SCOPE_REFUSAL_INJECTION } from "@/lib/chatbot/scope-validator";
import { sanitizeAssistantResponse, validateAssistantResponse } from "@/lib/chatbot/response-validator";
import { getChatbotConfig, isChatbotEnvEnabled } from "@/lib/chatbot/config";

const SAFE_FALLBACK_MESSAGE =
  "I can help with our menu, products, ordering, delivery and order tracking. Online payments are not currently available, and submitting an order does not mean it has been paid. Please contact the La Douceur team at /contact if you need anything else.";
import {
  DEFAULT_CHATBOT_CONFIG,
  type ChatPageContext,
  type ChatResponse,
  type ChatSession,
  type ChatbotStatus,
  type ChatbotConfig,
} from "@/lib/chatbot/types";

export type ChatRequestInput = {
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  page?: ChatPageContext;
};

function maxHistoryMessages() {
  const value = Number(process.env.CHATBOT_MAX_MESSAGES);
  if (!Number.isFinite(value)) return 20;
  return Math.max(4, Math.min(40, Math.round(value)));
}

function cleanPageContext(page: ChatPageContext | undefined): ChatPageContext | undefined {
  if (!page) return undefined;
  const path =
    typeof page.path === "string" && /^\/[a-zA-Z0-9\-._~!$&'()*+,;=:@%/?#]*$/.test(page.path)
      ? page.path.slice(0, 200)
      : undefined;
  const productSlug =
    typeof page.productSlug === "string" && /^[a-z0-9][a-z0-9-]{0,180}$/.test(page.productSlug)
      ? page.productSlug
      : undefined;
  return path || productSlug ? { path, productSlug } : undefined;
}

export async function getChatbotPublicStatus(): Promise<ChatbotStatus> {
  const [config, settings] = await Promise.all([getChatbotConfig(), getSettings()]);
  const enabled = config.enabled && isChatbotEnvEnabled();
  const provider = getProviderStatus();
  return {
    enabled,
    mode: !enabled ? "unavailable" : provider.configured ? "ai" : "faq",
    businessName: settings.businessName,
    welcomeMessage: config.welcomeMessage,
    suggestedQuestions: config.suggestedQuestions,
    availabilityMessage: config.availabilityMessage,
    maxMessages: maxHistoryMessages(),
  };
}

async function runProvider(options: {
  input: ChatRequestInput;
  session: ChatSession;
  config: ChatbotConfig;
}) {
  const provider = createProvider();
  if (!provider) return null;

  const knowledge = await buildKnowledgeContext();
  const systemPrompt = buildSystemPrompt({
    knowledge: knowledge.text,
    businessName: knowledge.businessName,
    session: options.session,
    page: cleanPageContext(options.input.page),
  });

  const history = options.input.messages
    .slice(-maxHistoryMessages())
    .map((message) => ({
      role: message.role,
      content: message.content.slice(0, 2000),
    }));

  const providerMessages: ProviderMessage[] = [
    { role: "system", content: systemPrompt },
    ...history,
  ];

  let turn = await provider.complete(providerMessages, TOOL_DEFINITIONS);

  for (let round = 0; round < 3; round++) {
    if (turn.toolCalls.length === 0) break;

    providerMessages.push({
      role: "assistant",
      content: turn.content,
      tool_calls: turn.toolCalls,
    });

    for (const call of turn.toolCalls.slice(0, 6)) {
      const result = await executeTool(call.function.name, call.function.arguments, options.session);
      providerMessages.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(result).slice(0, 6000),
      });
    }

    turn = await provider.complete(providerMessages, TOOL_DEFINITIONS);
  }

  const text = sanitizeAssistantResponse(turn.content ?? "");
  if (!text) return null;

  const validation = validateAssistantResponse(text);
  if (!validation.ok) {
    console.warn(`Chatbot provider response rejected: ${validation.reason}`);
    return null;
  }

  return validation.text;
}

export async function handleChat(
  input: ChatRequestInput,
  session: ChatSession,
  config?: ChatbotConfig,
): Promise<ChatResponse> {
  const resolvedConfig = config ?? (await getChatbotConfig());
  const suggestions = resolvedConfig.suggestedQuestions;

  if (!isChatbotEnvEnabled() || !resolvedConfig.enabled) {
    return {
      message: resolvedConfig.availabilityMessage,
      mode: "unavailable",
      suggestions,
      degraded: false,
    };
  }

  const lastUser = [...input.messages].reverse().find((message) => message.role === "user");
  if (!lastUser || !lastUser.content.trim()) {
    throw new ApiError("Please enter a message.", 400, "EMPTY_MESSAGE");
  }

  // A forged or earlier prompt-injection message remains dangerous once it is
  // included in model history, so scan the whole submitted conversation.
  if (input.messages.some((message) => isPromptInjection(message.content))) {
    return {
      message: SCOPE_REFUSAL_INJECTION,
      mode: "faq",
      suggestions,
      degraded: false,
    };
  }

  const scope = classifyMessage(lastUser.content);
  if (!scope.allowed) {
    return {
      message: refusalFor(scope),
      mode: "faq",
      suggestions,
      degraded: false,
    };
  }

  try {
    const aiText = await runProvider({ input, session, config: resolvedConfig });
    if (aiText) {
      return { message: aiText, mode: "ai", suggestions, degraded: false };
    }
  } catch (error) {
    console.error("Chatbot AI provider failed; using FAQ fallback.", error);
  }

  try {
    const tools = createBusinessTools(session);
    const fallback = await respondWithFallback({
      message: lastUser.content,
      history: input.messages.slice(-maxHistoryMessages()),
      tools,
      config: resolvedConfig,
      session,
      page: cleanPageContext(input.page),
    });
    // Admin-authored FAQ copy passes through the same safety gate as model
    // output, so it can never claim a payment or allergen guarantee.
    const validation = validateAssistantResponse(fallback.message);
    if (!validation.ok) {
      console.warn(`Chatbot FAQ response rejected: ${validation.reason}`);
      return {
        message: SAFE_FALLBACK_MESSAGE,
        mode: "faq",
        suggestions: fallback.suggestions,
        degraded: Boolean(getProviderStatus().configured),
      };
    }
    return {
      message: validation.text,
      mode: "faq",
      suggestions: fallback.suggestions,
      degraded: Boolean(getProviderStatus().configured),
    };
  } catch (error) {
    console.error("Chatbot fallback failed.", error);
    return {
      message: resolvedConfig.availabilityMessage || DEFAULT_CHATBOT_CONFIG.availabilityMessage,
      mode: "unavailable",
      suggestions,
      degraded: true,
    };
  }
}
