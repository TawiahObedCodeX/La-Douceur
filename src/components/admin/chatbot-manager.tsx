"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Save, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/client-api";
import { Badge, Card } from "@/components/ui/display";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { AdminFormPageSkeleton } from "@/components/loading/page-skeletons";
import { LoadError } from "@/components/loading/load-error";
import type { ChatbotConfig, ChatbotFeedbackEntry } from "@/lib/chatbot/types";

type AdminChatbotData = {
  config: ChatbotConfig;
  provider: { configured: boolean; provider: string | null; model: string | null };
  envEnabled: boolean;
  stats: {
    totalFeedback: number;
    helpful: number;
    notHelpful: number;
    helpfulRate: number | null;
  };
  feedback: ChatbotFeedbackEntry[];
};

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function modeLabel(data: AdminChatbotData) {
  if (!data.envEnabled || !data.config.enabled) return "Disabled";
  return data.provider.configured ? "AI enabled" : "FAQ mode";
}

export function ChatbotManager() {
  const { notify } = useToast();
  const [data, setData] = useState<AdminChatbotData | null>(null);
  const [config, setConfig] = useState<ChatbotConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const result = await apiRequest<AdminChatbotData>("/api/admin/chatbot");
      setData(result);
      setConfig(result.config);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not load assistant settings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function update<K extends keyof ChatbotConfig>(key: K, value: ChatbotConfig[K]) {
    setConfig((current) => (current ? { ...current, [key]: value } : current));
  }

  function updateSuggestion(index: number, value: string) {
    setConfig((current) => {
      if (!current) return current;
      const suggestedQuestions = [...current.suggestedQuestions];
      suggestedQuestions[index] = value;
      return { ...current, suggestedQuestions };
    });
  }

  function addSuggestion() {
    setConfig((current) =>
      current && current.suggestedQuestions.length < 6
        ? { ...current, suggestedQuestions: [...current.suggestedQuestions, ""] }
        : current,
    );
  }

  function removeSuggestion(index: number) {
    setConfig((current) =>
      current && current.suggestedQuestions.length > 1
        ? {
            ...current,
            suggestedQuestions: current.suggestedQuestions.filter((_, itemIndex) => itemIndex !== index),
          }
        : current,
    );
  }

  function updateFaq(index: number, key: "question" | "answer", value: string) {
    setConfig((current) => {
      if (!current) return current;
      const faqs = current.faqs.map((faq, itemIndex) =>
        itemIndex === index ? { ...faq, [key]: value } : faq,
      );
      return { ...current, faqs };
    });
  }

  function addFaq() {
    setConfig((current) =>
      current && current.faqs.length < 12
        ? { ...current, faqs: [...current.faqs, { question: "", answer: "" }] }
        : current,
    );
  }

  function removeFaq(index: number) {
    setConfig((current) =>
      current
        ? { ...current, faqs: current.faqs.filter((_, itemIndex) => itemIndex !== index) }
        : current,
    );
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!config) return;

    const cleaned: ChatbotConfig = {
      ...config,
      welcomeMessage: config.welcomeMessage.trim(),
      availabilityMessage: config.availabilityMessage.trim(),
      suggestedQuestions: config.suggestedQuestions.map((question) => question.trim()).filter(Boolean),
      faqs: config.faqs
        .map((faq) => ({ question: faq.question.trim(), answer: faq.answer.trim() }))
        .filter((faq) => faq.question && faq.answer),
    };

    if (cleaned.suggestedQuestions.length === 0) {
      notify("Add at least one suggested question.", "error");
      return;
    }

    setSaving(true);
    try {
      const result = await apiRequest<{ config: ChatbotConfig }>("/api/admin/chatbot", {
        method: "PATCH",
        body: JSON.stringify(cleaned),
      });
      setConfig(result.config);
      setData((current) => (current ? { ...current, config: result.config } : current));
      notify("Assistant settings saved.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save assistant settings.", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading && !data) {
    return <AdminFormPageSkeleton label="Loading virtual assistant settings" sections={4} />;
  }
  if (error && !data) {
    return <LoadError message={error} onRetry={() => void load()} />;
  }
  if (!data || !config) return null;

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Customer care</p>
          <h1 className="mt-2 font-display text-3xl">Virtual assistant</h1>
          <p className="mt-2 max-w-3xl text-sm text-ash-500">
            Configure the storefront chat assistant, review anonymised feedback and monitor its
            operating mode. Product, delivery, order and contact answers always come from the live
            database.
          </p>
        </div>
        <Button type="submit" loading={saving}>
          <Save className="h-4 w-4" /> Save settings
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ash-400">Mode</p>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone={data.provider.configured && data.config.enabled && data.envEnabled ? "success" : "neutral"}>
              {modeLabel(data)}
            </Badge>
          </div>
          <p className="mt-3 text-xs leading-5 text-ash-500">
            {!data.envEnabled
              ? "CHATBOT_ENABLED is set to false on the server. Chat is unavailable regardless of this setting."
              : data.provider.configured
                ? `Provider: ${data.provider.provider} · Model: ${data.provider.model}`
                : "No AI provider is configured. The assistant uses the deterministic FAQ responder with live business data."}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ash-400">Feedback</p>
          <p className="mt-2 font-display text-3xl">{data.stats.totalFeedback}</p>
          <p className="mt-1 text-xs text-ash-500">
            {data.stats.helpful} helpful · {data.stats.notHelpful} not helpful
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ash-400">Helpful rate</p>
          <p className="mt-2 font-display text-3xl">
            {data.stats.helpfulRate == null ? "—" : `${data.stats.helpfulRate}%`}
          </p>
          <p className="mt-1 text-xs text-ash-500">Based on customer feedback submitted in chat.</p>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl">Availability and welcome</h2>
            <p className="mt-1 text-sm text-ash-500">
              These messages appear to customers in the chat panel.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-ash-700">
            <input
              type="checkbox"
              className="h-4 w-4 accent-ash-800"
              checked={config.enabled}
              onChange={(event) => update("enabled", event.target.checked)}
            />
            Enable chat widget
          </label>
        </div>

        <div className="mt-5 grid gap-4">
          <Field label="Welcome message" htmlFor="chatbot-welcome" required>
            <Textarea
              id="chatbot-welcome"
              value={config.welcomeMessage}
              maxLength={600}
              required
              onChange={(event) => update("welcomeMessage", event.target.value)}
            />
          </Field>
          <Field
            label="Unavailable message"
            htmlFor="chatbot-unavailable"
            hint="Shown when the assistant is disabled or cannot respond."
            required
          >
            <Textarea
              id="chatbot-unavailable"
              value={config.availabilityMessage}
              maxLength={500}
              required
              onChange={(event) => update("availabilityMessage", event.target.value)}
            />
          </Field>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl">Suggested questions</h2>
            <p className="mt-1 text-sm text-ash-500">
              Up to six quick questions shown when the conversation starts.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addSuggestion}
            disabled={config.suggestedQuestions.length >= 6}
          >
            <Plus className="h-3.5 w-3.5" /> Add question
          </Button>
        </div>

        <div className="mt-5 space-y-3">
          {config.suggestedQuestions.map((question, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                value={question}
                maxLength={80}
                aria-label={`Suggested question ${index + 1}`}
                placeholder="e.g. Do you offer delivery?"
                onChange={(event) => updateSuggestion(index, event.target.value)}
              />
              <button
                type="button"
                onClick={() => removeSuggestion(index)}
                disabled={config.suggestedQuestions.length <= 1}
                className="rounded-lg p-2 text-ash-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={`Remove suggested question ${index + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl">Custom FAQ answers</h2>
            <p className="mt-1 max-w-2xl text-sm text-ash-500">
              Optional approved answers for questions not covered by the live database. Do not add
              prices, fees or policies that could become inaccurate. FAQs are also used in FAQ mode.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addFaq}
            disabled={config.faqs.length >= 12}
          >
            <Plus className="h-3.5 w-3.5" /> Add FAQ
          </Button>
        </div>

        {config.faqs.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-ash-200 bg-ash-50/60 p-4 text-sm text-ash-500">
            No custom FAQs yet. The assistant already answers from the live menu, delivery
            configuration, order data and store settings.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {config.faqs.map((faq, index) => (
              <div key={index} className="rounded-xl border border-ash-100 bg-ash-50/40 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <Field label={`FAQ ${index + 1} question`} htmlFor={`chatbot-faq-q-${index}`}>
                      <Input
                        id={`chatbot-faq-q-${index}`}
                        value={faq.question}
                        maxLength={200}
                        placeholder="e.g. Do you have vegan options?"
                        onChange={(event) => updateFaq(index, "question", event.target.value)}
                      />
                    </Field>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFaq(index)}
                    className="mt-6 rounded-lg p-2 text-ash-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label={`Remove FAQ ${index + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3">
                  <Field label="Approved answer" htmlFor={`chatbot-faq-a-${index}`}>
                    <Textarea
                      id={`chatbot-faq-a-${index}`}
                      value={faq.answer}
                      maxLength={1200}
                      placeholder="Keep the answer factual and point customers to /contact when details need confirmation."
                      onChange={(event) => updateFaq(index, "answer", event.target.value)}
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-6">
        <div>
          <h2 className="font-display text-xl">Recent feedback</h2>
          <p className="mt-1 text-sm text-ash-500">
            Anonymised helpful / not helpful votes. Conversations themselves are never stored on the
            server.
          </p>
        </div>

        {data.feedback.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-ash-200 bg-ash-50/60 p-4 text-sm text-ash-500">
            No feedback has been submitted yet.
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-ash-100">
            {data.feedback.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={
                      entry.helpful
                        ? "mt-0.5 rounded-full bg-green-100 p-1.5 text-green-700"
                        : "mt-0.5 rounded-full bg-ash-100 p-1.5 text-ash-500"
                    }
                  >
                    {entry.helpful ? (
                      <ThumbsUp className="h-3.5 w-3.5" />
                    ) : (
                      <ThumbsDown className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ash-700">
                      {entry.helpful ? "Helpful" : "Not helpful"}
                    </p>
                    <p className="text-xs text-ash-500">
                      {entry.topic ?? "Chat response"}
                      {entry.note ? ` · ${entry.note}` : ""}
                    </p>
                  </div>
                </div>
                <time className="text-xs text-ash-400" dateTime={entry.createdAt}>
                  {formatWhen(entry.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          <Save className="h-4 w-4" /> Save settings
        </Button>
      </div>
    </form>
  );
}
