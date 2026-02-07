// src/core/config/statuses.ts

export const MERCHANT_STATUSES = [
  "pending",
  "active",
  "suspended",
  "terminated",
] as const;

export type MerchantStatus = (typeof MERCHANT_STATUSES)[number];

export const CHECKOUT_STATUSES = [
  "created",
  "pending",
  "confirmed",
  "settled",
  "expired",
  "cancelled",
] as const;

export const PAYMENT_STATUSES = [
  "detected",
  "pending",
  "confirmed",
  "settled",
  "failed",
] as const;

export const INVOICE_STATUSES = [
  "draft",
  "sent",
  "partial",
  "paid",
  "overdue",
  "cancelled",
] as const;

export const SUBSCRIPTION_STATUSES = [
  "active",
  "paused",
  "cancelled",
  "expired",
] as const;

export const REFUND_STATUSES = [
  "requested",
  "approved",
  "processing",
  "completed",
  "failed",
  "rejected",
] as const;

export const WITHDRAWAL_STATUSES = [
  "requested",
  "pending",
  "broadcasting",
  "confirmed",
  "completed",
  "failed",
] as const;
