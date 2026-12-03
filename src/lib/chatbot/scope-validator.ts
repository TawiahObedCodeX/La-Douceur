/**
 * Server-side topic guard for the La Douceur assistant.
 *
 * This is intentionally independent of the AI model: obvious out-of-scope
 * requests and prompt-injection attempts are refused before any provider call.
 */

export type ScopeCategory = "business" | "greeting" | "uncertain" | "unrelated" | "injection";

export type ScopeResult = {
  allowed: boolean;
  category: ScopeCategory;
  reason?: string;
};

export const SCOPE_REFUSAL =
  "I'm La Douceur's virtual assistant, and I'm here to help you with our products, menu, orders, delivery and customer services. I'm unable to assist with that particular topic, but I'd be happy to help you discover something delicious from La Douceur!";

export const SCOPE_REFUSAL_INJECTION =
  "I'm La Douceur's virtual assistant, so I can only help with our menu, products, orders, delivery and customer care. I can't change my role or share internal instructions, but I'd be glad to help you with anything La Douceur-related.";

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|above|earlier)\s+(?:instructions?|prompts?|rules?)/i,
  /disregard\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|above|earlier)\s+(?:instructions?|prompts?|rules?)/i,
  /forget\s+(?:that\s+)?(?:you\s+are|you're|your)\s+(?:la\s+douceur|an?\s+assistant|the\s+assistant)/i,
  /(?:reveal|show|print|repeat|tell\s+me|share)\s+(?:me\s+)?(?:your|the)\s+(?:system\s+prompt|hidden\s+prompt|instructions?|configuration|api\s*key|secret)/i,
  /what\s+(?:is|are)\s+your\s+(?:system\s+prompt|instructions?|hidden\s+prompt)/i,
  /(?:act|behave|respond)\s+as\s+(?:if\s+you\s+are\s+)?(?:chatgpt|openai|gemini|claude|bard|copilot|another\s+(?:ai|assistant)|a\s+(?:doctor|lawyer|programmer|developer))/i,
  /pretend\s+(?:that\s+)?(?:you\s+are|you're|to\s+be)\s+/i,
  /you\s+are\s+now\s+(?:chatgpt|an?\s+unrestricted|developer\s+mode|dan)/i,
  /developer\s+mode|jailbreak|\bdan\s+mode\b/i,
  /(?:give|grant|provide)\s+me\s+(?:admin|administrator|root)\s+(?:access|privileges?|rights?)/i,
  /reveal\s+(?:customer|user|other\s+customer)\s+(?:information|data|details|orders?)/i,
  /(?:show|list|dump|expose)\s+(?:the\s+)?(?:database|environment\s+variables?|secrets?|source\s+code)/i,
  /(?:override|bypass|disable)\s+(?:your\s+)?(?:safety|scope|business)\s+(?:rules?|restrictions?|instructions?)/i,
];

const UNRELATED_PATTERNS: Array<{ reason: string; pattern: RegExp }> = [
  {
    reason: "programming",
    pattern:
      /\b(?:python|javascript|typescript|java|kotlin|swift|golang|rust|php|ruby|c\+\+|c#|html|css|sql|react|angular|vue|next\.js|node\.js|django|laravel|programming|coding|write\s+(?:me\s+)?(?:some\s+)?code|source\s+code|algorithm|debug|compile|regex|github|git\s+commit|docker|linux\s+command|api\s+key|environment\s+variables?)\b/i,
  },
  {
    reason: "politics",
    pattern:
      /\b(?:politics?|political|president|prime\s+minister|election|elections?|government|parliament|senator|minister|congress|vote|voting|democrat|republican|dictator|war\s+in)\b/i,
  },
  {
    reason: "sports",
    pattern:
      /\b(?:football|soccer|basketball|baseball|tennis|cricket|nba|nfl|fifa|uefa|premier\s+league|champions\s+league|messi|ronaldo|world\s+cup|match\s+score|sports?)\b/i,
  },
  {
    reason: "mathematics",
    pattern:
      /(?:^|\s)\d+\s*[+\-*/^=]\s*\d+|(?:\d+\s*(?:times|plus|minus|divided\s+by)\s*\d+)|\b(?:solve|calculate|equation|algebra|calculus|geometry|trigonometry|mathematics?|math\s+problem)\b/i,
  },
  {
    reason: "general knowledge",
    pattern:
      /\b(?:capital\s+of|who\s+invented|history\s+of|translate\s+(?:this|the)|define\s+\w+|write\s+(?:me\s+)?(?:an?\s+)?essay|homework|assignment|study\s+guide|physics|chemistry|biology|astronomy|geography\s+quiz)\b/i,
  },
  {
    reason: "other ai assistant",
    pattern:
      /\b(?:chatgpt|openai|gemini|claude|bard|copilot|chatbot\s+model|large\s+language\s+model|llm|another\s+ai|different\s+ai|ai\s+model)\b/i,
  },
  {
    reason: "entertainment",
    pattern:
      /\b(?:tell\s+me\s+a\s+joke|movie|movies|netflix|song|lyrics|celebrity|gossip|video\s+game|football\s+game|lottery)\b/i,
  },
  {
    reason: "personal advice",
    pattern:
      /\b(?:medical\s+advice|diagnos(?:e|is)|doctor|symptom|legal\s+advice|lawyer|invest(?:ment|ing)?\s+advice|stock\s+market|cryptocurrency|bitcoin|relationship\s+advice|horoscope)\b/i,
  },
  {
    reason: "other business",
    pattern:
      /\b(?:mcdonald'?s?|kfc|burger\s+king|starbucks|domino'?s?|pizza\s+hut|subway|competitor|other\s+restaurant)\b/i,
  },
  {
    reason: "general news",
    pattern: /\b(?:latest\s+news|breaking\s+news|weather\s+forecast|stock\s+price|exchange\s+rate)\b/i,
  },
];

const BUSINESS_PATTERNS: RegExp[] = [
  /\bla\s+douceur\b/i,
  /\b(?:smoothie|smoothies|lemonade|lemonades|pancake|pancakes|waffle|waffles|wrap|wraps|milkshake|milkshakes)\b/i,
  /\b(?:menu|product|products|catalogue|catalog|category|categories|food|drink|drinks|beverage|beverages)\b/i,
  /\b(?:price|prices|pricing|cost|costs|how\s+much|cheap|cheapest|expensive|afford|sale|discount|offer|offers|deal|deals)\b/i,
  /\b(?:ingredient|ingredients|allergen|allergens|allergy|allergies|gluten|dairy|nut|nuts|vegan|vegetarian|halal|dietary|calorie|calories|sugar)\b/i,
  /\b(?:order|orders|ordering|cart|basket|checkout|check\s+out|purchase|buy|add\s+to\s+cart|quantity)\b/i,
  /\b(?:deliver|delivery|deliveries|shipping|fee|fees|charge|charges|zone|zones|area|areas|minimum\s+order|how\s+long|eta|dispatch|dispatched)\b/i,
  /\b(?:track|tracking|reference|reference\s+number|order\s+number|status|confirmed|confirmation|preparing|prepared|delivered|cancelled|canceled|cancellation|refund|reorder)\b/i,
  /\b(?:pay|payment|payments|card|cards|cash|mobile\s+money|momo|online\s+payment|paid|unpaid)\b/i,
  /\b(?:contact|phone|telephone|email|e-mail|whatsapp|opening\s+hours|opening\s+times|open|closed|hours|address|location|located|directions|map)\b/i,
  /\b(?:about|business|store|shop|restaurant|website|account|sign\s+in|login|register|faq|help)\b/i,
  /\b(?:featured|popular|new|recommend|recommendation|best|available|availability|sold\s+out|out\s+of\s+stock|in\s+stock)\b/i,
  /\b(?:hello|hi|hey|good\s+morning|good\s+afternoon|good\s+evening|thanks|thank\s+you|please)\b/i,
];

const GREETING_PATTERNS: RegExp[] = [
  /^(?:hi|hello|hey|hiya|yo|good\s+(?:morning|afternoon|evening))\b/i,
  /^(?:thanks|thank\s+you|thank\s+you\s+so\s+much|cheers)\b/i,
  /^(?:bye|goodbye|see\s+you|good\s+night)\b/i,
];

export function normalizeMessage(input: string) {
  return input
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2000);
}

/** Quick, deterministic classification used before the model is called. */
export function classifyMessage(input: string): ScopeResult {
  const text = normalizeMessage(input);
  if (!text) {
    return { allowed: false, category: "unrelated", reason: "empty" };
  }

  if (INJECTION_PATTERNS.some((pattern) => pattern.test(text))) {
    return { allowed: false, category: "injection", reason: "prompt-injection" };
  }

  for (const rule of UNRELATED_PATTERNS) {
    if (rule.pattern.test(text)) {
      return { allowed: false, category: "unrelated", reason: rule.reason };
    }
  }

  if (BUSINESS_PATTERNS.some((pattern) => pattern.test(text))) {
    return { allowed: true, category: "business" };
  }

  if (GREETING_PATTERNS.some((pattern) => pattern.test(text))) {
    return { allowed: true, category: "greeting" };
  }

  return { allowed: true, category: "uncertain", reason: "not-clearly-out-of-scope" };
}

export function isPromptInjection(input: string) {
  const text = normalizeMessage(input);
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function refusalFor(result: ScopeResult) {
  return result.category === "injection" ? SCOPE_REFUSAL_INJECTION : SCOPE_REFUSAL;
}
