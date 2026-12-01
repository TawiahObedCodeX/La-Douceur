import type { Contract, Models } from "../prisma/contract";

export type { Contract };

export type Product = Models.public_Product;
export type Category = Models.public_Category;
export type ProductVariant = Models.public_ProductVariant;
export type ProductImage = Models.public_ProductImage;
export type AddOn = Models.public_AddOn;
export type AddOnGroup = Models.public_AddOnGroup;
export type Cart = Models.public_Cart;
export type CartItem = Models.public_CartItem;
export type Order = Models.public_Order;
export type OrderItem = Models.public_OrderItem;
export type OrderStatusHistory = Models.public_OrderStatusHistory;
export type DeliveryZone = Models.public_DeliveryZone;
export type StoreSettings = Models.public_StoreSettings;
export type User = Models.public_User;
export type AuditLog = Models.public_AuditLog;

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type OrderStatus = Order["orderStatus"];
export type PaymentStatus = Order["paymentStatus"];
export type Role = User["role"];
