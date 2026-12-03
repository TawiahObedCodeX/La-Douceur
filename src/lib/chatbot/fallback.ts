import { formatMoney } from "@/lib/utils";
import type { BusinessTools } from "@/lib/chatbot/business-tools";
import { SCOPE_REFUSAL } from "@/lib/chatbot/scope-validator";
import type { ChatPageContext, ChatSession, ChatbotConfig, ChatbotFaq } from "@/lib/chatbot/types";

export type FallbackTools = BusinessTools;

type FallbackHistoryMessage = { role: "user" | "assistant"; content: string };

type FallbackProduct = Awaited<ReturnType<BusinessTools["searchProducts"]>>["products"][number];
type ProductDetails = Awaited<ReturnType<BusinessTools["getProductDetails"]>>;
type StoreInfo = Awaited<ReturnType<BusinessTools["getStoreInformation"]>>;

const CATEGORY_TERMS = new Set([
  "smoothie",
  "smoothies",
  "lemonade",
  "lemonades",
  "pancake",
  "pancakes",
  "waffle",
  "waffles",
  "wrap",
  "wraps",
]);

const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "with", "is", "are", "do", "does",
  "did", "can", "could", "would", "should", "i", "me", "my", "we", "our", "you", "your", "it", "its",
  "this", "that", "these", "those", "what", "which", "who", "how", "where", "when", "why", "have",
  "has", "any", "some", "please", "want", "need", "like", "about", "from", "at", "be", "been", "was",
  "were", "there", "here", "one", "ones", "cheapest", "cheap", "price", "prices", "cost", "much",
  "tell", "show", "give", "get", "find", "available", "availability", "option", "options", "order",
  "orders", "buy", "purchase", "deliver", "delivery", "do", "offer", "sell", "menu", "la", "douceur",
]);

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
}

function significantWords(value: string) {
  return [...new Set(normalize(value).split(/[^a-z0-9]+/).filter((word) => word.length > 2 && !STOP_WORDS.has(word)))];
}

function detectCategory(text: string): string | null {
  const value = normalize(text);
  if (/\bsmoothies?\b/.test(value)) return "smoothies";
  if (/\blemonades?\b/.test(value)) return "lemonades";
  if (/\bpancakes?\b/.test(value)) return "pancakes";
  if (/\bwaffles?\b/.test(value)) return "waffles";
  if (/\bwraps?\b/.test(value)) return "wraps";
  return null;
}

function isPureGreeting(text: string) {
  return /^(?:hi|hello|hey|hiya|yo|good\s+(?:morning|afternoon|evening)|how\s+are\s+you)[!.,\s]*$/i.test(text);
}

function isThanks(text: string) {
  return /^(?:thanks|thank\s+you|thank\s+you\s+so\s+much|cheers)[!.,\s]*$/i.test(text);
}

function includesAny(text: string, pattern: RegExp) {
  return pattern.test(text);
}

function extractArea(text: string) {
  const match = text.match(
    /(?:deliver(?:y|ies)?\s+(?:to|in)|within|area\s+of|zone\s+of|located\s+in|i(?:'m|\s+am)\s+in)\s+([a-zA-Z][a-zA-Z\s,.'-]{2,70})/i,
  );
  if (!match) return undefined;
  return match[1]
    .replace(/\b(?:please|today|tomorrow|now)\b/gi, "")
    .replace(/[?.!]+$/, "")
    .trim();
}

function extractTrackingToken(text: string) {
  const explicit = text.match(
    /(?:tracking\s*(?:reference|token|code)|reference\s*(?:number|code)?|token)[\s:#-]*([A-Za-z0-9_-]{16,})/i,
  );
  if (explicit) return explicit[1];
  const standalone = text.match(/\b[A-Za-z0-9_-]{24,}\b/);
  return standalone ? standalone[0] : null;
}

function productLine(product: FallbackProduct, currency: string) {
  return `• ${product.name} — ${formatMoney(product.price, currency)}${
    product.available ? "" : " (currently unavailable)"
  } — /products/${product.slug}`;
}

function productList(products: FallbackProduct[], currency: string) {
  return products.map((product) => productLine(product, currency)).join("\n");
}

function pickSuggestions(config: ChatbotConfig, count = 4) {
  return config.suggestedQuestions.slice(0, count);
}

function findFaq(text: string, faqs: ChatbotFaq[]) {
  const words = significantWords(text);
  if (words.length === 0) return null;

  let best: { faq: ChatbotFaq; score: number } | null = null;
  for (const faq of faqs) {
    const faqWords = significantWords(faq.question);
    if (faqWords.length === 0) continue;
    const matches = faqWords.filter((word) => words.includes(word)).length;
    const score = matches / faqWords.length;
    if (score >= 0.6 && (!best || score > best.score)) best = { faq, score };
  }
  return best?.faq ?? null;
}

async function findMentionedProduct(
  text: string,
  tools: FallbackTools,
  category: string | null,
): Promise<FallbackProduct | null> {
  const candidates = significantWords(text)
    .filter((word) => !CATEGORY_TERMS.has(word))
    .sort((a, b) => b.length - a.length)
    .slice(0, 4);

  for (const term of candidates) {
    const result = await tools.searchProducts({ query: term, includeUnavailable: true });
    const pool = category
      ? result.products.filter((product) => normalize(product.category ?? "").includes(category))
      : result.products;
    const match =
      pool.find((product) => normalize(product.name).includes(term)) ??
      pool.find((product) => term.includes(normalize(product.name)));
    if (match) return match;
  }
  return null;
}

function categoryProductsText(
  products: FallbackProduct[],
  category: string,
  currency: string,
) {
  if (products.length === 0) {
    return `I couldn't find any ${category} in the current menu. Please explore the full menu at /menu for the latest selection.`;
  }
  const available = products.filter((product) => product.available);
  const unavailable = products.filter((product) => !product.available);
  const lines = [`Here are the ${category} on our current menu:`];
  if (available.length > 0) lines.push(productList(available, currency));
  if (unavailable.length > 0) {
    lines.push("Currently unavailable:");
    lines.push(productList(unavailable, currency));
  }
  lines.push("You can explore the full menu at /menu.");
  return lines.join("\n");
}

function orderStatusText(
  result: Awaited<ReturnType<BusinessTools["getOrderStatus"]>>,
  currency: string,
) {
  if (!result.found || !("order" in result) || !result.order) {
    return result.message ?? "I couldn't find that order. Please check the reference and try again.";
  }

  const order = result.order;
  const lines = [
    `Order ${order.orderNumber} is currently ${order.status.replaceAll("_", " ").toLowerCase()}.`,
    `Payment status: ${order.paymentStatus.replaceAll("_", " ")}.`,
    `Total: ${formatMoney(order.total, currency)}.`,
  ];
  if (order.items.length > 0) {
    lines.push(
      `Items: ${order.items
        .map((item) => `${item.quantity}× ${item.name}`)
        .join(", ")}.`,
    );
  }
  if (order.deliveryZone) lines.push(`Delivery zone: ${order.deliveryZone}.`);
  lines.push(`You can view the full progress at ${order.url}.`);
  return lines.join("\n");
}

function storeContactText(store: StoreInfo) {
  const parts: string[] = [];
  if (store.contactPhone) parts.push(`Phone: ${store.contactPhone}`);
  if (store.contactEmail) parts.push(`Email: ${store.contactEmail}`);
  if (store.address) parts.push(`Address: ${store.address}`);
  if (store.openingHours.length > 0) {
    parts.push(`Opening hours: ${store.openingHours.map((entry) => `${entry.day} ${entry.hours}`).join("; ")}`);
  }
  if (parts.length === 0) {
    return "Contact details and opening hours have not been published yet. You can use the contact page at /contact or the order tracking page at /orders/track.";
  }
  return `${parts.join("\n")}\n\nYou can also reach the team through /contact.`;
}

async function deliveryText(
  tools: FallbackTools,
  store: StoreInfo,
  currency: string,
  area: string | undefined,
) {
  if (!store.deliveryEnabled) {
    return "Delivery is currently unavailable according to our store configuration. You can still browse the menu at /menu or contact the team at /contact for assistance.";
  }

  const delivery = await tools.getDeliveryInformation({ area });
  if (delivery.zones.length === 0) {
    return "Delivery is enabled, but our delivery zones and charges have not been confirmed yet. Please contact the team at /contact so they can confirm availability and the delivery fee for your address.";
  }

  const lines: string[] = [];
  if (area && delivery.matchedZone) {
    const zone = delivery.matchedZone;
    lines.push(`For ${area}, the configured delivery zone is ${zone.name}.`);
    lines.push(`Delivery fee: ${formatMoney(zone.fee, currency)}.`);
    if (zone.minimumOrderAmount > 0) lines.push(`Minimum order: ${formatMoney(zone.minimumOrderAmount, currency)}.`);
    if (zone.freeDeliveryThreshold != null) {
      lines.push(`Free delivery from ${formatMoney(zone.freeDeliveryThreshold, currency)}.`);
    }
    if (zone.estimatedDeliveryMinutes != null) {
      lines.push(
        `Estimated delivery: ${zone.estimatedDeliveryMinutes}${
          zone.estimatedDeliveryMaxMinutes != null ? `–${zone.estimatedDeliveryMaxMinutes}` : ""
        } minutes.`,
      );
    }
  } else if (area) {
    lines.push(
      `I don't have confirmed delivery details for ${area} in the current configuration. Please contact the team at /contact for confirmation.`,
    );
    lines.push(`Configured zones: ${delivery.zones.map((zone) => zone.name).join(", ")}.`);
  } else {
    lines.push("We currently have these delivery zones configured:");
    for (const zone of delivery.zones) {
      const estimate =
        zone.estimatedDeliveryMinutes != null
          ? `, estimated ${zone.estimatedDeliveryMinutes}${
              zone.estimatedDeliveryMaxMinutes != null ? `–${zone.estimatedDeliveryMaxMinutes}` : ""
            } minutes`
          : "";
      lines.push(
        `• ${zone.name}: fee ${formatMoney(zone.fee, currency)}; minimum order ${
          zone.minimumOrderAmount > 0 ? formatMoney(zone.minimumOrderAmount, currency) : "none configured"
        }${estimate}`,
      );
    }
    lines.push("Share your delivery area and I can check which configured zone applies.");
  }
  lines.push("You can enter your address at checkout at /checkout.");
  return lines.join("\n");
}

export async function respondWithFallback(options: {
  message: string;
  history?: FallbackHistoryMessage[];
  tools: FallbackTools;
  config: ChatbotConfig;
  session: ChatSession;
  page?: ChatPageContext;
}): Promise<{ message: string; suggestions: string[] }> {
  const { message, history = [], tools, config, session } = options;
  const text = message.trim();
  const lower = normalize(text);
  const suggestions = pickSuggestions(config);

  const previousUserText = [...history].reverse().find((entry) => entry.role === "user")?.content ?? "";
  const lookupText = `${previousUserText} ${text}`;
  const category = detectCategory(text) ?? detectCategory(previousUserText);

  const store = await tools.getStoreInformation();
  const currency = store.currency || "GHS";

  if (isPureGreeting(text)) {
    return {
      message: `Hello${session ? `, ${session.firstName}` : ""}! I'm the La Douceur virtual assistant. I can help you explore our menu, find product and delivery information, place an order, or check an order reference. How can I help?`,
      suggestions,
    };
  }

  if (isThanks(text)) {
    return {
      message: "You're very welcome! If there's anything else you'd like to know about La Douceur, I'm here to help.",
      suggestions,
    };
  }

  // Order tracking must be handled before generic order/payment guidance.
  if (
    includesAny(lower, /\b(?:track|tracking|where\s+is\s+my\s+order|where'?s\s+my\s+order|order\s+status|my\s+orders?|order\s+number|reference|confirmed|confirmation|preparing|prepared|dispatched|delivered|out\s+for\s+delivery|cancel(?:led|ation)?|refund)\b/)
  ) {
    if (includesAny(lower, /\bcancel|refund\b/)) {
      return {
        message: `Cancellation and refund arrangements are confirmed by the La Douceur team. ${storeContactText(store)}`,
        suggestions,
      };
    }

    const token = extractTrackingToken(text);
    if (!token && !session) {
      return {
        message:
          "To protect your privacy, I need the secure tracking reference from your order confirmation page. Order numbers alone cannot be used to view an order.\n\nYou can paste the reference at /orders/track.",
        suggestions,
      };
    }

    const orderResult = await tools.getOrderStatus(token ? { trackingToken: token } : {});
    return { message: orderStatusText(orderResult, currency), suggestions };
  }

  if (includesAny(lower, /\b(?:reorder|order\s+again|buy\s+again)\b/)) {
    return {
      message: session
        ? "You can reorder from your account order history at /account."
        : "You can reorder by browsing the menu at /menu. Sign in at /account/login to see your previous orders and reorder from there.",
      suggestions,
    };
  }

  if (includesAny(lower, /\b(?:pay|payment|payments|card|cards|cash|mobile\s+money|momo|paid|unpaid|online\s+payment)\b/)) {
    return {
      message:
        "Online payments are not currently available. You can submit your order without completing an online payment, and the La Douceur team will confirm the payment arrangements. Submitting an order does not mean it has been paid.",
      suggestions,
    };
  }

  if (
    includesAny(lower, /\b(?:deliver|delivery|deliveries|shipping|fee|fees|charge|charges|zone|zones|minimum\s+order|how\s+long|eta|dispatch|out\s+for\s+delivery|bring\s+it\s+to)\b/) ||
    /deliver\s+to/i.test(text)
  ) {
    return { message: await deliveryText(tools, store, currency, extractArea(text)), suggestions };
  }

  if (
    includesAny(lower, /\b(?:how\s+do\s+i\s+(?:place|make|submit)|how\s+to\s+(?:place|make|submit)|place\s+an\s+order|ordering\s+process|add\s+to\s+cart|use\s+the\s+cart|checkout|check\s+out|start\s+an\s+order|order\s+online)\b/)
  ) {
    const guidance = tools.getOrderingGuidance();
    return {
      message: `Here's how to order from La Douceur:\n${guidance.steps
        .map((step, index) => `${index + 1}. ${step}`)
        .join("\n")}\n\n${guidance.paymentNote}`,
      suggestions,
    };
  }

  if (includesAny(lower, /\b(?:contact|phone|telephone|email|e-mail|whatsapp|opening\s+hours|opening\s+times|open|closed|hours|address|location|located|directions|map|where\s+are\s+you)\b/)) {
    return { message: storeContactText(store), suggestions };
  }

  if (includesAny(lower, /\b(?:allergen|allergens|allergy|allergies|gluten|dairy|nut|nuts|vegan|vegetarian|halal|dietary|ingredient|ingredients|contain|contains|made\s+of)\b/)) {
    const product = await findMentionedProduct(lookupText, tools, category);
    if (!product) {
      return {
        message:
          "I can check recorded ingredients and allergen information for a specific item. Which product would you like me to look up? You can also browse the menu at /menu.",
        suggestions,
      };
    }
    const details = await tools.getProductDetails({ name: product.name });
    if (!details.found || !details.product) {
      return {
        message: "I couldn't find that product in the current menu. Please explore /menu for the latest selection.",
        suggestions,
      };
    }
    const item = details.product;
    const lines = [`Details recorded for ${item.name}:`];
    lines.push(item.ingredients ? `Ingredients: ${item.ingredients}` : "Ingredients: not recorded for this item.");
    lines.push(
      item.allergenInformation
        ? `Allergen information: ${item.allergenInformation}`
        : "Allergen information: not recorded. I can't guarantee that this item is allergen-free, so please contact the team at /contact for confirmation before ordering.",
    );
    if (item.dietaryInformation) lines.push(`Dietary information: ${item.dietaryInformation}`);
    lines.push(`View the item: /products/${item.slug}`);
    return { message: lines.join("\n"), suggestions };
  }

  if (includesAny(lower, /\b(?:price|prices|pricing|cost|costs|how\s+much|cheap|cheapest|expensive|afford|sale|discount|offer|deal)\b/)) {
    const product = await findMentionedProduct(lookupText, tools, category);
    if (product) {
      const details = await tools.getProductDetails({ name: product.name });
      const item = details.found ? details.product : undefined;
      const lines = [
        `${product.name} is ${formatMoney(product.price, currency)}${
          item?.salePrice != null && item.salePrice < item.basePrice
            ? ` (sale price; regular price ${formatMoney(item.basePrice, currency)})`
            : ""
        }.`,
      ];
      if (item?.variants && item.variants.length > 0) {
        lines.push(
          `Available options: ${item.variants
            .map((variant) =>
              `${variant.name}${variant.additionalPrice > 0 ? ` +${formatMoney(variant.additionalPrice, currency)}` : ""}`,
            )
            .join(", ")}.`,
        );
      }
      lines.push(product.available ? "It is currently available to order." : "It is currently marked as unavailable.");
      lines.push(`View it at /products/${product.slug}.`);
      return { message: lines.join("\n"), suggestions };
    }

    if (category) {
      const result = await tools.searchProducts({ category, includeUnavailable: true });
      const available = result.products.filter((entry) => entry.available).sort((a, b) => a.price - b.price);
      if (available.length > 0) {
        return {
          message: `Here are the ${category}, with the lowest price first:\n${productList(available, currency)}\n\nExplore the full menu at /menu.`,
          suggestions,
        };
      }
    }

    const result = await tools.searchProducts({ query: significantWords(text).join(" ") });
    if (result.products.length > 0) {
      return {
        message: `Here are the current prices I found:\n${productList(result.products, currency)}\n\nView the full menu at /menu.`,
        suggestions,
      };
    }

    return {
      message:
        "Prices are shown on each product page and in the menu at /menu. I couldn't match a specific product from your message, so please tell me the item name and I can check its current price.",
      suggestions,
    };
  }

  if (includesAny(lower, /\b(?:available|availability|sold\s+out|out\s+of\s+stock|in\s+stock)\b/)) {
    const product = await findMentionedProduct(lookupText, tools, category);
    if (product) {
      return {
        message: `${product.name} is currently ${product.available ? "available to order" : "unavailable"}.\nView it at /products/${product.slug}.`,
        suggestions,
      };
    }
    if (category) {
      const result = await tools.searchProducts({ category, includeUnavailable: true });
      const availableCount = result.products.filter((entry) => entry.available).length;
      return {
        message: `${availableCount} of ${result.products.length} ${category} are currently available. You can see the latest selection at /menu.`,
        suggestions,
      };
    }
    return {
      message: `The store is currently ${store.storeOpen ? "open for orders" : "closed for orders"}. You can see live availability on the menu at /menu.`,
      suggestions,
    };
  }

  if (includesAny(lower, /\b(?:smoothie|smoothies|lemonade|lemonades|pancake|pancakes|waffle|waffles|wrap|wraps|menu|product|products|catalogue|catalog|category|categories|food|drink|drinks|beverage|beverages|featured|popular|recommend|recommendation|best)\b/)) {
    if (category) {
      const result = await tools.searchProducts({ category, includeUnavailable: true });
      return { message: categoryProductsText(result.products, category, currency), suggestions };
    }

    const [categoryResult, productResult] = await Promise.all([
      tools.getCategories(),
      tools.searchProducts({}),
    ]);
    const lines = ["La Douceur offers these menu categories:"];
    for (const entry of categoryResult.categories) {
      lines.push(
        `• ${entry.name} — ${entry.availableProductCount} available item${
          entry.availableProductCount === 1 ? "" : "s"
        } — /menu?category=${encodeURIComponent(entry.slug)}`,
      );
    }
    const featured = productResult.products.filter((product) => product.featured).slice(0, 4);
    if (featured.length > 0) {
      lines.push("");
      lines.push("Featured right now:");
      lines.push(productList(featured, currency));
    }
    lines.push("");
    lines.push("Explore the full menu at /menu.");
    return { message: lines.join("\n"), suggestions };
  }

  if (includesAny(lower, /\b(?:about|who\s+are\s+you|what\s+are\s+you|your\s+name|business|store|shop|restaurant|tagline|dreams)\b/)) {
    const about =
      store.aboutText ||
      "La Douceur is a food and beverage store. You can explore the current menu to see exactly what is available.";
    return {
      message: `${about}\n\nOur tagline is "A Taste of Dreams." You can learn more at /about or explore the menu at /menu.`,
      suggestions,
    };
  }

  const faq = findFaq(text, config.faqs);
  if (faq) {
    return { message: faq.answer, suggestions };
  }

  if (session && includesAny(lower, /\b(?:my\s+orders?|order\s+history|previous\s+orders?)\b/)) {
    const orders = await tools.getCustomerOrders();
    if (orders.orders.length === 0) {
      return {
        message: "You don't have any orders on your account yet. You can explore the menu at /menu.",
        suggestions,
      };
    }
    return {
      message: `Your recent orders:\n${orders.orders
        .map(
          (order) =>
            `• ${order.orderNumber} — ${order.status.replaceAll("_", " ")} — ${formatMoney(order.total, currency)} — ${order.url}`,
        )
        .join("\n")}`,
      suggestions,
    };
  }

  return {
    message: `${SCOPE_REFUSAL}\n\nYou can ask me about our menu, product prices and ingredients, delivery, placing an order, or tracking an order.`,
    suggestions,
  };
}
