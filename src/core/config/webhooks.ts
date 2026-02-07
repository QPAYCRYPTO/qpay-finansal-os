// src/core/config/webhooks.ts
// Webhook event isimleri ve payload tipleri

export type WebhookEvent =
  | "invoice.created"
  | "invoice.paid"
  | "invoice.overdue"
  | "checkout.created"
  | "checkout.paid"
  | "payment.detected"
  | "payment.confirmed"
  | "payment.settled"
  | "refund.created"
  | "refund.completed"
  | "withdrawal.requested"
  | "withdrawal.completed"
  | "subscription.created"
  | "subscription.renewed"
  | "subscription.cancelled"
  | "merchant.created"
  | "merchant.suspended";

export interface WebhookEventDefinition {
  event: WebhookEvent;
  description: string;
}

export const WEBHOOK_EVENTS: WebhookEventDefinition[] = [
  { event: "invoice.created", description: "New invoice created" },
  { event: "invoice.paid", description: "Invoice fully paid" },
  { event: "invoice.overdue", description: "Invoice overdue" },
  { event: "checkout.created", description: "Checkout created" },
  { event: "checkout.paid", description: "Checkout paid" },
  { event: "payment.detected", description: "On-chain tx detected" },
  { event: "payment.confirmed", description: "On-chain tx confirmed" },
  { event: "payment.settled", description: "Payment fully settled" },
  { event: "refund.created", description: "Refund requested/created" },
  { event: "refund.completed", description: "Refund completed" },
  { event: "withdrawal.requested", description: "Withdrawal requested" },
  { event: "withdrawal.completed", description: "Withdrawal completed" },
  { event: "subscription.created", description: "Subscription created" },
  { event: "subscription.renewed", description: "Subscription renewed" },
  { event: "subscription.cancelled", description: "Subscription cancelled" },
  { event: "merchant.created", description: "Merchant onboarded" },
  { event: "merchant.suspended", description: "Merchant suspended" },
];

export const WEBHOOK_EVENT_SET = new Set<WebhookEvent>(
  WEBHOOK_EVENTS.map((e) => e.event)
);
