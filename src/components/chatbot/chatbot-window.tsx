"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/client-api";
import { ChatbotError } from "@/components/chatbot/chatbot-error";
import { ChatbotHeader } from "@/components/chatbot/chatbot-header";
import { ChatbotInput } from "@/components/chatbot/chatbot-input";
import { ChatbotMessages, type FeedbackValue } from "@/components/chatbot/chatbot-messages";
import { ChatbotQuickActions } from "@/components/chatbot/chatbot-quick-actions";
import { ChatbotTyping } from "@/components/chatbot/chatbot-typing";
import type { ChatMessage, ChatResponse, ChatbotStatus } from "@/lib/chatbot/types";

const STORAGE_KEY = "ld_chatbot_v1";
const MAX_STORED_MESSAGES = 40;

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function makeMessage(role: ChatMessage["role"], content: string): ChatMessage {
  return { id: newId(), role, content, createdAt: new Date().toISOString() };
}

function readStoredMessages(): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ChatMessage =>
          Boolean(item) &&
          typeof item === "object" &&
          ((item as ChatMessage).role === "user" || (item as ChatMessage).role === "assistant") &&
          typeof (item as ChatMessage).content === "string" &&
          typeof (item as ChatMessage).id === "string",
      )
      .slice(-MAX_STORED_MESSAGES);
  } catch {
    return [];
  }
}

function currentPageContext() {
  if (typeof window === "undefined") return undefined;
  const path = window.location.pathname.slice(0, 200);
  const match = path.match(/^\/products\/([^/?#]+)/);
  return { path, productSlug: match?.[1] };
}

export function ChatbotWindow({
  businessName,
  logo,
  onClose,
}: {
  businessName: string;
  logo?: string | null;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<ChatbotStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [typing, setTyping] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [sendError, setSendError] = useState<{
    message: string;
    userMessageId: string;
    text: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<Record<string, FeedbackValue>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sendingRef = useRef(false);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    setStatusError(null);
    try {
      setStatus(await apiRequest<ChatbotStatus>("/api/chatbot", {}, 15_000));
      setDegraded(false);
    } catch (error) {
      setStatusError(
        error instanceof Error
          ? error.message
          : "Our virtual assistant is having a little trouble at the moment.",
      );
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    setMessages(readStoredMessages());
    setInitialized(true);
  }, []);

  useEffect(() => {
    if (!status || !initialized || !status.enabled) return;
    setMessages((current) =>
      current.length > 0 ? current : [makeMessage("assistant", status.welcomeMessage)],
    );
  }, [status, initialized]);

  useEffect(() => {
    if (!initialized) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_STORED_MESSAGES)));
    } catch {
      // Storage can be unavailable in private browsing; the chat still works in memory.
    }
  }, [messages, initialized]);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, typing, sendError]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function send(text: string, options?: { replaceMessageId?: string }) {
    const clean = text.trim().slice(0, 2000);
    if (!clean || sendingRef.current || typing || !status?.enabled) return;

    sendingRef.current = true;
    const userMessage = makeMessage("user", clean);
    const base = options?.replaceMessageId
      ? messages.filter((message) => message.id !== options.replaceMessageId)
      : messages;
    const next = [...base, userMessage];

    setSendError(null);
    setMessages(next);
    setTyping(true);

    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;

    try {
      const response = await apiRequest<ChatResponse>(
        "/api/chatbot",
        {
          method: "POST",
          body: JSON.stringify({
            messages: next.map(({ role, content }) => ({ role, content })).slice(-20),
            page: currentPageContext(),
          }),
          signal: controller.signal,
        },
        40_000,
      );

      setMessages((current) => [...current, makeMessage("assistant", response.message)]);
      // A configured provider may fail and fall back to FAQ mode. Surface that
      // honestly in the header instead of continuing to claim AI is online.
      if (response.mode === "ai") setDegraded(false);
      else if (response.degraded) setDegraded(true);
    } catch (error) {
      if (controller.signal.aborted) return;
      setSendError({
        message:
          "Our virtual assistant is having a little trouble at the moment. Please try again or contact La Douceur directly.",
        userMessageId: userMessage.id,
        text: clean,
      });
      if (error instanceof Error && error.message) {
        // Keep the customer-facing copy generic; the detailed error stays in the console.
        console.warn("Chatbot request failed:", error.message);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        sendingRef.current = false;
        setTyping(false);
      }
    }
  }

  function retry() {
    if (!sendError) return;
    const failed = sendError;
    setSendError(null);
    void send(failed.text, { replaceMessageId: failed.userMessageId });
  }

  function newConversation() {
    abortRef.current?.abort();
    abortRef.current = null;
    sendingRef.current = false;
    setTyping(false);
    setSendError(null);
    setFeedback({});
    setMessages(status?.enabled ? [makeMessage("assistant", status.welcomeMessage)] : []);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
  }

  async function giveFeedback(messageId: string, helpful: boolean) {
    setFeedback((current) => ({ ...current, [messageId]: "sending" }));
    try {
      await apiRequest("/api/chatbot/feedback", {
        method: "POST",
        body: JSON.stringify({ helpful, topic: "chat-response" }),
      });
      setFeedback((current) => ({
        ...current,
        [messageId]: helpful ? "helpful" : "not-helpful",
      }));
    } catch {
      setFeedback((current) => ({ ...current, [messageId]: "error" }));
    }
  }

  const available = Boolean(status?.enabled);
  const showQuickActions = available && messages.length <= 1 && !typing;

  return (
    <div
      role="dialog"
      aria-label="La Douceur virtual assistant"
      aria-modal="false"
      className="fixed inset-x-0 bottom-0 z-[70] flex h-[min(88dvh,720px)] w-full flex-col overflow-hidden rounded-t-2xl border border-ash-200 bg-white shadow-lift sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[min(640px,calc(100vh-3rem))] sm:w-[min(420px,calc(100vw-3rem))] sm:rounded-2xl"
    >
      <ChatbotHeader
        businessName={businessName}
        logo={logo}
        mode={degraded ? "faq" : status?.mode ?? "unavailable"}
        onMinimize={onClose}
        onClose={onClose}
        onNewConversation={newConversation}
      />

      <div
        ref={scrollRef}
        className="flex-1 space-y-5 overflow-y-auto overscroll-contain bg-ash-50/70 px-4 py-4"
        aria-live="polite"
        aria-busy={typing || loadingStatus}
      >
        {loadingStatus ? (
          <ChatbotTyping label="Connecting to the virtual assistant" />
        ) : statusError ? (
          <ChatbotError
            message={`${statusError} You can also contact La Douceur directly.`}
            onRetry={() => void loadStatus()}
          />
        ) : !available ? (
          <div className="rounded-xl border border-ash-200 bg-white p-4 text-sm text-ash-600">
            <p>{status?.availabilityMessage}</p>
            <Link href="/contact" className="mt-3 inline-block font-medium text-ash-800 underline">
              Contact La Douceur
            </Link>
          </div>
        ) : (
          <>
            <ChatbotMessages messages={messages} feedback={feedback} onFeedback={giveFeedback} />
            {showQuickActions && (
              <ChatbotQuickActions
                suggestions={status?.suggestedQuestions ?? []}
                onSelect={(suggestion) => void send(suggestion)}
                disabled={typing}
              />
            )}
            {typing && <ChatbotTyping />}
            {sendError && <ChatbotError message={sendError.message} onRetry={retry} />}
          </>
        )}
      </div>

      {available ? (
        <ChatbotInput disabled={typing || loadingStatus} onSend={(value) => void send(value)} />
      ) : (
        <div className="border-t border-ash-100 bg-white p-3 text-center text-[11px] text-ash-500">
          Chat is temporarily unavailable. Please use the{" "}
          <Link href="/contact" className="font-medium text-ash-800 underline">
            contact page
          </Link>
          .
        </div>
      )}
    </div>
  );
}
