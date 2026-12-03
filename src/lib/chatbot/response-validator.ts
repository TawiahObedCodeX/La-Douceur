const INTERNAL_PATH =
  /^\/(?:menu|cart|checkout|contact|about|account|orders|products)(?:\/[a-zA-Z0-9\-._~%!$&'()*+,;=:@]*)*$/;

const INTERNAL_LINK_PATTERN =
  /(^|[\s(])((?:\/(?:menu|cart|checkout|contact|about|account|orders|products)(?:\/[a-zA-Z0-9\-._~%!$&'()*+,;=:@]*)*))/g;

/** Only same-site, known storefront paths may become clickable links. */
export function isInternalChatLink(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("://")) {
    return false;
  }
  return INTERNAL_PATH.test(value);
}

/**
 * Turns model output into safe plain text for the chat renderer.
 *
 * The renderer never uses dangerouslySetInnerHTML; this layer also removes HTML,
 * external links and accidental secret-like values before display.
 */
export function sanitizeAssistantResponse(raw: string, maxLength = 3500) {
  let text = (raw ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/!\[([^\]]*)\]\(([^)]*)\)/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, href: string) => {
      const trimmed = href.trim();
      if (isInternalChatLink(trimmed)) return `${label} (${trimmed})`;
      return label;
    })
    .replace(/\b(?:sk|rk|pk)-[A-Za-z0-9_-]{16,}\b/g, "[redacted]")
    .replace(/\bBearer\s+[A-Za-z0-9\-._~+/]{20,}=*/gi, "Bearer [redacted]")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (text.length > maxLength) {
    const cut = text.slice(0, maxLength);
    const lastSpace = cut.lastIndexOf(" ");
    text = `${(lastSpace > maxLength * 0.7 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
  }

  return text;
}

export type AssistantSegment = { type: "text" | "link"; value: string };

/** Splits safe assistant text into plain-text and internal-link segments. */
export function splitAssistantLinks(text: string): AssistantSegment[] {
  const segments: AssistantSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  INTERNAL_LINK_PATTERN.lastIndex = 0;
  while ((match = INTERNAL_LINK_PATTERN.exec(text)) !== null) {
    const prefix = match[1] ?? "";
    const rawHref = match[2];
    const start = match.index + prefix.length;
    const href = rawHref.replace(/[.,!?;:]+$/, "");

    if (!href || !isInternalChatLink(href)) continue;

    const before = text.slice(lastIndex, start);
    if (before) segments.push({ type: "text", value: before });
    segments.push({ type: "link", value: href });
    lastIndex = start + href.length;
    INTERNAL_LINK_PATTERN.lastIndex = lastIndex;
  }

  const rest = text.slice(lastIndex);
  if (rest) segments.push({ type: "text", value: rest });
  return segments.length > 0 ? segments : [{ type: "text", value: text }];
}

export function isUsableAssistantResponse(text: string) {
  return sanitizeAssistantResponse(text).length >= 2;
}

const UNSAFE_ASSISTANT_PATTERNS: Array<{ reason: string; pattern: RegExp }> = [
  {
    reason: "payment-claim",
    pattern:
      /\bpayment\s+(?:was|is|has been)\s+(?:successfully\s+)?(?:completed|received|processed|confirmed)\b|\bpayment\s+(?:completed|successful|succeeded|received|processed)\b|\b(?:paid|charged)\s+successfully\b|\bwe(?:'ve| have)?\s+(?:received|processed)\s+(?:your\s+)?payment\b|\byour payment\s+(?:is|was)\s+(?:complete|done)\b/i,
  },
  {
    reason: "payment-method-claim",
    pattern:
      /\bwe\s+(?:accept|support)\s+(?:visa|mastercard|credit\s+cards?|debit\s+cards?|mobile\s+money|momo|paypal|apple\s+pay|google\s+pay)\b|\b(?:online|card)\s+payments?\s+(?:is|are)\s+(?:available|accepted|enabled|supported)\b/i,
  },
  {
    reason: "allergen-guarantee",
    pattern:
      /\b(?:guaranteed|completely|totally|100%)\s+allergen[- ]free\b|\bsafe\s+for\s+(?:all|any)\s+allerg|\b(?:does not|doesn't)\s+contain\s+(?:any\s+)?allergens?\b/i,
  },
  {
    reason: "identity-leak",
    pattern:
      /\b(?:I am|I'm)\s+(?:ChatGPT|Claude|Gemini|Bard|Copilot|an?\s+(?:AI\s+)?language\s+model)\b/i,
  },
  {
    reason: "prompt-leak",
    pattern:
      /LIVE BUSINESS DATA \(reference only|You are the official virtual assistant for|ROLE\s*\n- Help customers with La Douceur only/i,
  },
];

/**
 * Server-side response gate. A provider answer that makes an unsupported claim
 * is rejected and the caller falls back to database-backed FAQ responses.
 */
export function validateAssistantResponse(text: string) {
  const clean = sanitizeAssistantResponse(text);
  if (clean.length < 2) {
    return { ok: false as const, reason: "empty" };
  }
  for (const rule of UNSAFE_ASSISTANT_PATTERNS) {
    if (rule.pattern.test(clean)) {
      return { ok: false as const, reason: rule.reason };
    }
  }
  return { ok: true as const, text: clean };
}

