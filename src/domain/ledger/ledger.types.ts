// src/domain/ledger/ledger.types.ts

export type LedgerSide = "debit" | "credit";

export type LedgerAccount =
  | "vault_operational"
  | "vault_treasury"
  | "vault_risk"
  | string;

export type LedgerTxType =
  | "PAYMENT_IN"
  | "WITHDRAWAL_OUT"
  | "FEE"
  | "FX_CONVERT"
  | "REFUND_OUT"
  | "ADJUSTMENT"
  | string;

export interface LedgerListOptions {
  merchantId: string;
  paymentId?: string;
  vaultId?: string;
  assetCode?: string;
  txType?: string;
  account?: string;
  side?: LedgerSide;
  createdFrom?: Date;
  createdTo?: Date;
  limit?: number;
}

export interface LedgerListResult<T = unknown> {
  items: T[];
  total: number;
}
