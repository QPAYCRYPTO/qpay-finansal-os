export type ListMerchantCustomersParams = {
  merchantId: string;
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  country?: string;
};

export type MerchantCustomerListItem = {
  id: string;
  email: string | null;
  phone: string | null;
  country: string | null;
  status: string;
  riskScore: number | null;
  createdAt: Date;
  updatedAt: Date;
  invoiceCount: number;
  paymentCount: number;
  subscriptionCount: number;
};

export type MerchantCustomerListResult = {
  items: MerchantCustomerListItem[];
  page: number;
  pageSize: number;
  total: number;
};

export type GetMerchantCustomerByIdParams = {
  merchantId: string;
  customerId: string;
};

export type MerchantCustomerSummary = {
  ltvAtomic: bigint;
  paymentsCount: number;
  invoicesCount: number;
  subscriptionsCount: number;
  lastInvoiceAt: Date | null;
  lastPaymentAt: Date | null;
  lastSubscriptionAt: Date | null;
  lastActivityAt: Date | null;
};

export type MerchantCustomerInvoiceItem = {
  id: string;
  currency: string;
  totalAtomic: bigint;
  status: string;
  createdAt: Date;
  dueDate: Date | null;
};

export type MerchantCustomerPaymentItem = {
  id: string;
  assetCode: string;
  chainCode: string;
  amountAtomic: bigint;
  status: string;
  observedAt: Date | null;
  settledAt: Date | null;
  createdAt: Date;
};

export type MerchantCustomerSubscriptionItem = {
  id: string;
  planId: string;
  status: string;
  nextBillingAt: Date | null;
  createdAt: Date;
};

export type MerchantCustomerDetail = {
  id: string;
  email: string | null;
  phone: string | null;
  country: string | null;
  status: string;
  riskScore: number | null;
  createdAt: Date;
  updatedAt: Date;
  summary: MerchantCustomerSummary;
  invoices: MerchantCustomerInvoiceItem[];
  payments: MerchantCustomerPaymentItem[];
  subscriptions: MerchantCustomerSubscriptionItem[];
};

export type ListMerchantCustomerInvoicesParams = {
  merchantId: string;
  customerId: string;
  limit?: number;
};

export type ListMerchantCustomerSubscriptionsParams = {
  merchantId: string;
  customerId: string;
  limit?: number;
};
