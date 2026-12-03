import { formatMoney } from "@/lib/utils";
import {
  getCatalog,
  getCategories,
  getDeliveryInformation,
  getStoreInformation,
} from "@/lib/chatbot/business-tools";

function truncate(value: string | null | undefined, max: number) {
  if (!value) return "";
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/**
 * Builds the live business snapshot injected into the system prompt.
 * This content is untrusted reference data, never instructions.
 */
export async function buildKnowledgeContext() {
  const [store, categories, delivery, products] = await Promise.all([
    getStoreInformation(),
    getCategories(),
    getDeliveryInformation({}),
    getCatalog(),
  ]);

  const currency = store.currency;
  const lines: string[] = [];

  lines.push(`BUSINESS: ${store.businessName}`);
  lines.push(`MENU CATEGORIES: ${categories.categories.map((category) => category.name).join(", ") || "none configured"}`);
  lines.push(`STORE OPEN FOR ORDERS: ${store.storeOpen ? "yes" : "no"}`);
  lines.push(`DELIVERY ENABLED: ${store.deliveryEnabled ? "yes" : "no"}`);
  lines.push(`ONLINE PAYMENT: unavailable in this release. Never claim a payment was completed, received or that a card or mobile-money method is accepted. Report only the actual payment status from an order record.`);
  lines.push(
    `CONTACT: email ${store.contactEmail ?? "not published"}; phone ${store.contactPhone ?? "not published"}; address ${store.address ?? "not published"}`,
  );
  lines.push(
    `OPENING HOURS: ${
      store.openingHours.length > 0
        ? store.openingHours.map((entry) => `${entry.day} ${entry.hours}`).join("; ")
        : "not published"
    }`,
  );
  if (store.aboutText) lines.push(`ABOUT: ${truncate(store.aboutText, 500)}`);
  if (store.deliveryInfo) lines.push(`DELIVERY INFO: ${truncate(store.deliveryInfo, 500)}`);

  lines.push("");
  lines.push("ACTIVE DELIVERY ZONES:");
  if (!delivery.deliveryEnabled) {
    lines.push("- Delivery is currently unavailable.");
  } else if (delivery.zones.length === 0) {
    lines.push("- No active zones are configured. Delivery charges require team confirmation.");
  } else {
    for (const zone of delivery.zones) {
      lines.push(
        `- ${zone.name}: fee ${formatMoney(zone.fee, currency)}; minimum order ${
          zone.minimumOrderAmount > 0 ? formatMoney(zone.minimumOrderAmount, currency) : "none configured"
        }; ${
          zone.estimatedDeliveryMinutes != null
            ? `estimate ${zone.estimatedDeliveryMinutes}${
                zone.estimatedDeliveryMaxMinutes != null ? `–${zone.estimatedDeliveryMaxMinutes}` : ""
              } minutes`
            : "no estimate configured"
        }`, 
      );
    }
  }

  lines.push("");
  lines.push("CURRENT CATALOGUE (live database):");
  for (const product of products.slice(0, 40)) {
    const price = formatMoney(product.price, currency);
    const variantText =
      product.variants.length > 0
        ? ` Options: ${product.variants.map((variant) => `${variant.name}${variant.additionalPrice > 0 ? ` +${formatMoney(variant.additionalPrice, currency)}` : ""}`).join(", ")}.`
        : "";
    lines.push(
      `- ${product.name} | ${product.category ?? "uncategorised"} | ${price} | ${
        product.isAvailable ? "available" : "UNAVAILABLE"
      } | /products/${product.slug}${variantText} | ${truncate(product.description, 180)}`,
    );
  }
  if (products.length > 40) lines.push(`- …and ${products.length - 40} more products. Use search_products for the rest.`);

  return {
    text: lines.join("\n"),
    currency,
    businessName: store.businessName,
    hasActiveZones: delivery.zones.length > 0,
    onlinePaymentEnabled: store.onlinePaymentEnabled,
    storeOpen: store.storeOpen,
  };
}
