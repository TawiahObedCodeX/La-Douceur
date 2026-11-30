/**
 * Centralized payment configuration.
 *
 * Online payment processing is disabled for the initial release. No provider SDK is
 * installed or called anywhere in the application. The flag exists as the single future
 * integration point; checkout always uses the "pay on confirmation" message below.
 */
export const paymentConfig = {
  enabled: process.env.PAYMENT_ENABLED === "true",
  providers: [] as const,
  message:
    "Payment will be arranged with La Douceur after your order is confirmed. No online payment is taken at checkout.",
} as const;
