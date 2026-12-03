export type ProviderToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

export type ProviderMessage =
  | { role: "system" | "user"; content: string }
  | {
      role: "assistant";
      content: string | null;
      tool_calls?: ProviderToolCall[];
    }
  | { role: "tool"; tool_call_id: string; content: string };

export type ProviderTurn = {
  content: string | null;
  toolCalls: ProviderToolCall[];
};

type ProviderConfig = {
  provider: string;
  apiKey: string;
  model: string;
  baseUrl: string;
};

const BASE_URLS: Record<string, string> = {
  openai: "https://api.openai.com/v1",
  openrouter: "https://openrouter.ai/api/v1",
  groq: "https://api.groq.com/openai/v1",
  mistral: "https://api.mistral.ai/v1",
  together: "https://api.together.xyz/v1",
  deepseek: "https://api.deepseek.com/v1",
};

function resolveProviderConfig(): ProviderConfig | null {
  const provider = (process.env.AI_PROVIDER ?? "").trim().toLowerCase();
  const apiKey = (process.env.AI_API_KEY ?? "").trim();
  const model = (process.env.AI_MODEL ?? "").trim();
  const explicitBaseUrl = (process.env.AI_BASE_URL ?? "").trim().replace(/\/+$/, "");

  if (provider === "disabled" || provider === "none" || provider === "off") return null;

  if (!apiKey || !model) return null;

  if (provider === "custom" || provider === "openai-compatible") {
    if (!explicitBaseUrl) return null;
    return { provider: provider || "custom", apiKey, model, baseUrl: explicitBaseUrl };
  }

  const baseUrl = explicitBaseUrl || BASE_URLS[provider] || (provider ? "" : BASE_URLS.openai);
  if (!baseUrl) return null;
  return { provider: provider || "openai", apiKey, model, baseUrl };
}

export function getProviderStatus() {
  const config = resolveProviderConfig();
  if (!config) return { configured: false, provider: null, model: null };
  return { configured: true, provider: config.provider, model: config.model };
}

export type ChatProvider = {
  name: string;
  model: string;
  complete: (messages: ProviderMessage[], tools: readonly unknown[]) => Promise<ProviderTurn>;
};

type OpenAiResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: Array<{
        id?: string;
        type?: string;
        function?: { name?: string; arguments?: string };
      }>;
    };
  }>;
};

export function createProvider(): ChatProvider | null {
  const config = resolveProviderConfig();
  if (!config) return null;

  return {
    name: config.provider,
    model: config.model,
    async complete(messages, tools) {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      };
      if (config.provider === "openrouter") {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL;
        if (appUrl) headers["HTTP-Referer"] = appUrl;
        headers["X-Title"] = "La Douceur Virtual Assistant";
      }

      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: config.model,
          messages,
          tools,
          tool_choice: "auto",
          temperature: 0.25,
          max_tokens: 700,
        }),
        signal: AbortSignal.timeout(25_000),
      });

      if (!response.ok) {
        // Never include the response body or key in errors surfaced to customers.
        throw new Error(`AI provider request failed with status ${response.status}.`);
      }

      const payload = (await response.json()) as OpenAiResponse;
      const message = payload.choices?.[0]?.message;
      if (!message) throw new Error("AI provider returned an empty response.");

      const toolCalls: ProviderToolCall[] = (message.tool_calls ?? [])
        .filter((call) => call.function?.name)
        .map((call, index) => ({
          id: call.id ?? `tool-${Date.now()}-${index}`,
          type: "function",
          function: {
            name: call.function?.name ?? "",
            arguments: call.function?.arguments ?? "{}",
          },
        }));

      return {
        content: typeof message.content === "string" ? message.content : null,
        toolCalls,
      };
    },
  };
}
