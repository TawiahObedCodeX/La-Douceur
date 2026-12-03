import { z } from "zod";

export const emailSchema = z.string().email().max(254).transform((v) => v.trim().toLowerCase());
export const phoneSchema = z.string().trim().min(7).max(30);

export const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: emailSchema,
  phone: phoneSchema.optional().or(z.literal("")),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const cartAddSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).nullable().optional(),
  addOnIds: z.array(z.string().min(1)).max(20).default([]),
  quantity: z.number().int().min(1).max(50).default(1),
});

export const cartUpdateSchema = z.object({
  quantity: z.number().int().min(0).max(50),
});

export const addressSchema = z.object({
  recipientName: z.string().trim().min(2).max(120),
  recipientPhone: phoneSchema,
  region: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(120),
  area: z.string().trim().min(1).max(120),
  street: z.string().trim().min(1).max(160),
  houseNumber: z.string().trim().min(1).max(60),
  landmark: z.string().trim().max(160).optional().or(z.literal("")),
  deliveryInstructions: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const coordinatesSchema = z.object({
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});

export const checkoutSchema = addressSchema
  .merge(coordinatesSchema)
  .extend({
    customerFirstName: z.string().trim().min(1).max(80),
    customerLastName: z.string().trim().min(1).max(80),
    customerEmail: emailSchema,
    customerPhone: phoneSchema,
    deliveryZoneId: z.string().min(1).nullable().optional(),
    customerNotes: z.string().trim().max(1000).optional().or(z.literal("")),
    saveAddress: z.boolean().default(false),
  })
  .refine(
    (data) =>
      (data.latitude == null && data.longitude == null) ||
      (data.latitude != null && data.longitude != null),
    { message: "Latitude and longitude must be provided together.", path: ["latitude"] },
  );

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  image: z.string().trim().max(500).optional().or(z.literal("")),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(10000).default(0),
});

export const productSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(1).max(160),
  slug: z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(1).max(3000),
  basePrice: z.number().int().min(0).max(100000000),
  salePrice: z.number().int().min(0).max(100000000).nullable().optional(),
  image: z.string().trim().max(500).optional().or(z.literal("")),
  isFeatured: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
  ingredients: z.string().trim().max(2000).optional().or(z.literal("")),
  allergenInformation: z.string().trim().max(2000).optional().or(z.literal("")),
  dietaryInformation: z.string().trim().max(1000).optional().or(z.literal("")),
  preparationTime: z.number().int().min(0).max(1440).nullable().optional(),
  preparationInfo: z.string().trim().max(1000).optional().or(z.literal("")),
  addOnGroupIds: z.array(z.string()).default([]),
});

export const variantSchema = z.object({
  name: z.string().trim().min(1).max(100),
  additionalPrice: z.number().int().min(0).max(100000000).default(0),
  isAvailable: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});

export const addOnGroupSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  isAvailable: z.boolean().default(true),
});

export const addOnSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  additionalPrice: z.number().int().min(0).max(100000000).default(0),
  isAvailable: z.boolean().default(true),
});

export const deliveryZoneSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  deliveryFee: z.number().int().min(0).max(100000000),
  minimumOrderAmount: z.number().int().min(0).max(100000000).default(0),
  freeDeliveryThreshold: z.number().int().min(0).max(100000000).nullable().optional(),
  estimatedDeliveryMinutes: z.number().int().min(0).max(10080).nullable().optional(),
  estimatedDeliveryMaxMinutes: z.number().int().min(0).max(10080).nullable().optional(),
  keywords: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
  maxDistanceKm: z.number().min(0).max(100000).nullable().optional(),
  feePerKm: z.number().min(0).max(1000000).nullable().optional(),
  baseDistanceKm: z.number().min(0).max(100000).nullable().optional(),
  isActive: z.boolean().default(true),
});

export const orderStatusSchema = z.enum([
  "ORDER_PLACED",
  "CONFIRMED",
  "PREPARING",
  "READY_FOR_DISPATCH",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
]);

export const adminOrderUpdateSchema = z.object({
  status: orderStatusSchema.optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED", "NOT_REQUIRED"]).optional(),
  note: z.string().trim().max(1000).optional(),
  cancelledReason: z.string().trim().max(500).optional(),
});

export const settingsSchema = z.object({
  businessName: z.string().trim().min(1).max(160),
  logo: z.string().trim().max(500).optional().or(z.literal("")),
  contactEmail: z.string().trim().max(254).optional().or(z.literal("")),
  contactPhone: z.string().trim().max(60).optional().or(z.literal("")),
  address: z.string().trim().max(1000).optional().or(z.literal("")),
  storeLatitude: z.number().min(-90).max(90).nullable().optional(),
  storeLongitude: z.number().min(-180).max(180).nullable().optional(),
  currency: z.string().trim().length(3).default("GHS"),
  deliveryEnabled: z.boolean().default(true),
  storeOpen: z.boolean().default(true),
  aboutText: z.string().trim().max(5000).optional().or(z.literal("")),
  deliveryInfo: z.string().trim().max(5000).optional().or(z.literal("")),
  openingHours: z.array(z.object({ day: z.string(), hours: z.string() })).default([]),
  socialLinks: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
  testimonials: z.array(z.object({ name: z.string(), quote: z.string() })).default([]),
  addressLabels: z.record(z.string().max(80)).default({}),
});

export const chatMessageSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(2000),
  })
  .strict();

export const chatRequestSchema = z
  .object({
    messages: z.array(chatMessageSchema).min(1).max(20),
    page: z
      .object({
        path: z.string().trim().max(200).optional(),
        productSlug: z.string().trim().max(200).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const chatbotFeedbackSchema = z
  .object({
    helpful: z.boolean(),
    topic: z.string().trim().max(120).optional(),
    note: z.string().trim().max(300).optional(),
  })
  .strict();

export const chatbotConfigSchema = z
  .object({
    enabled: z.boolean(),
    welcomeMessage: z.string().trim().min(10).max(600),
    suggestedQuestions: z.array(z.string().trim().min(2).max(80)).min(1).max(6),
    availabilityMessage: z.string().trim().min(10).max(500),
    faqs: z
      .array(
        z.object({
          question: z.string().trim().min(2).max(200),
          answer: z.string().trim().min(2).max(1200),
        }),
      )
      .max(12)
      .default([]),
  })
  .strict();


export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type DeliveryZoneInput = z.infer<typeof deliveryZoneSchema>;

export function firstZodError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Invalid input.";
}
