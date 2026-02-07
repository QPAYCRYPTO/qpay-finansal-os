// src/core/config/notifications.ts

export type NotificationChannel = "email" | "telegram" | "whatsapp";

export interface NotificationTemplateConfig {
  id: string;
  eventKey: string;
  defaultSubject?: string;
  defaultBody?: string;
  channels: NotificationChannel[];
  isEnabledByDefault: boolean;
}

export const NOTIFICATION_TEMPLATES: NotificationTemplateConfig[] = [
  {
    id: "payment-confirmed-email",
    eventKey: "payment.confirmed",
    defaultSubject: "Payment received",
    defaultBody: "A new payment has been confirmed.",
    channels: ["email"],
    isEnabledByDefault: true,
  },
  {
    id: "invoice-overdue-email",
    eventKey: "invoice.overdue",
    defaultSubject: "Invoice overdue",
    defaultBody: "An invoice has become overdue.",
    channels: ["email"],
    isEnabledByDefault: true,
  },
];
