// src/domain/payments/payments.types.ts

/** On-chain payment status seti (schema ile uyumlu) */
export type PaymentStatus =
  | "detected"
  | "pending"
  | "confirmed"
  | "settled"
  | "failed";

/** Backoffice tarafında invoice durumları (faz-3 ready) */
export type InvoiceStatus =
  | "draft"
  | "sent"
  | "partial"
  | "paid"
  | "overdue"
  | "cancelled"
  | "refunded"   // faz-3 parasal iade
  | "disputed";  // faz-3 chargeback / dizpute senaryoları

/** /api/merchant/payments listesi için query DTO */
export interface ListPaymentsQuery {
  merchantId: string;
  status?: PaymentStatus;
  limit?: number; // optional yapıldı, default server tarafında 50
}

/** Payments listesinde göstereceğimiz özet satır modeli */
export interface PaymentSummary {
  id: string;
  merchantId: string;

  checkoutId?: string | null;
  customerId?: string | null;

  assetCode: string;
  chainCode: string;
  amountAtomic: bigint; // domain → bigint, transport → string

  status: PaymentStatus;

  createdAt: Date;
  settledAt?: Date | null;
}

/** Invoice create/update için temel input DTO */
export interface CreateInvoiceInput {
  merchantId: string;
  customerId?: string;

  currency: string; // USD, EUR, TRY, BRL, AED...
  totalAtomic: bigint | number | string;

  checkoutId?: string; // faz-3 pipeline için ek

  dueDate?: Date;
  status?: InvoiceStatus;
  metadata?: Record<string, unknown>;
}

/** Merchant bazlı invoice listesi için filtre DTO */
export interface ListInvoicesQuery {
  merchantId: string;
  status?: InvoiceStatus;
  limit?: number;
}
