// src/core/config/webhookEvents.ts

export type WebhookEvent =
  | "payment.created"
  | "payment.confirmed"
  | "payment.settled"
  | "invoice.created"
  | "invoice.paid"
  | "subscription.created"
  | "subscription.renewed"
  | "subscription.cancelled"
  | "refund.created"
  | "refund.completed"
  | "withdrawal.requested"
  | "withdrawal.completed";

export const WEBHOOK_EVENTS: WebhookEvent[] = [
  "payment.created",
  "payment.confirmed",
  "payment.settled",
  "invoice.created",
  "invoice.paid",
  "subscription.created",
  "subscription.renewed",
  "subscription.cancelled",
  "refund.created",
  "refund.completed",
  "withdrawal.requested",
  "withdrawal.completed",
];
