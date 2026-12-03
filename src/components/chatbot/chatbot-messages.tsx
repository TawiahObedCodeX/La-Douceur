"use client";

import Link from "next/link";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { splitAssistantLinks } from "@/lib/chatbot/response-validator";
import type { ChatMessage } from "@/lib/chatbot/types";

export type FeedbackValue = "helpful" | "not-helpful" | "sending" | "error";

export function ChatbotMessages({
  messages,
  feedback,
  onFeedback,
}: {
  messages: ChatMessage[];
  feedback: Record<string, FeedbackValue>;
  onFeedback: (messageId: string, helpful: boolean) => void;
}) {
  return (
    <div className="space-y-4">
      {messages.map((message, index) => {
        const isAssistant = message.role === "assistant";
        const state = feedback[message.id];
        const showFeedback = isAssistant && index > 0 && state !== "sending";

        return (
          <div key={message.id} className={isAssistant ? "flex items-end gap-2" : "flex justify-end"}>
            {isAssistant && (
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ash-800 text-[11px] font-semibold text-white"
              >
                L
              </span>
            )}
            <div className={isAssistant ? "max-w-[85%]" : "max-w-[85%]"}>
              <div
                className={
                  isAssistant
                    ? "rounded-2xl rounded-bl-sm border border-ash-100 bg-white px-4 py-3 text-sm leading-6 text-ash-700 shadow-soft"
                    : "rounded-2xl rounded-br-sm bg-ash-800 px-4 py-3 text-sm leading-6 text-white shadow-soft"
                }
              >
                {isAssistant ? (
                  <p className="whitespace-pre-wrap break-words">
                    {splitAssistantLinks(message.content).map((segment, segmentIndex) =>
                      segment.type === "link" ? (
                        <Link
                          key={`${message.id}-link-${segmentIndex}`}
                          href={segment.value}
                          className="font-medium text-ash-900 underline decoration-ash-300 underline-offset-2 hover:decoration-ash-700"
                        >
                          {segment.value}
                        </Link>
                      ) : (
                        <span key={`${message.id}-text-${segmentIndex}`}>{segment.value}</span>
                      ),
                    )}
                  </p>
                ) : (
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                )}
              </div>

              {showFeedback && (
                <div className="mt-1.5 flex items-center gap-2 pl-1">
                  {state === "helpful" || state === "not-helpful" ? (
                    <span className="text-[11px] text-ash-400">Thanks for the feedback.</span>
                  ) : state === "error" ? (
                    <span className="text-[11px] text-red-500">Feedback could not be saved.</span>
                  ) : (
                    <>
                      <span className="text-[11px] text-ash-400">Helpful?</span>
                      <button
                        type="button"
                        onClick={() => onFeedback(message.id, true)}
                        className="rounded-full p-1 text-ash-400 transition-colors hover:bg-citrus-100 hover:text-ash-700"
                        aria-label="This response was helpful"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onFeedback(message.id, false)}
                        className="rounded-full p-1 text-ash-400 transition-colors hover:bg-ash-100 hover:text-ash-700"
                        aria-label="This response was not helpful"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
