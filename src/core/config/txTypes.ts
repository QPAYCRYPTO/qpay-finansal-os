// src/core/config/txTypes.ts

export type TxType =
  | "PAYMENT_IN"
  | "REFUND_OUT"
  | "WITHDRAWAL_OUT"
  | "FEE"
  | "FX_CONVERT"
  | "ADJUSTMENT"
  | "BALANCE_OPEN"
  | "BALANCE_CLOSE";

export interface TxTypeConfig {
  type: TxType;
  description: string;
  affectsVaultBalance: boolean;
}

export const TX_TYPES: TxTypeConfig[] = [
  {
    type: "PAYMENT_IN",
    description: "Customer payment into merchant vault.",
    affectsVaultBalance: true,
  },
  {
    type: "REFUND_OUT",
    description: "Refund back to customer.",
    affectsVaultBalance: true,
  },
  {
    type: "WITHDRAWAL_OUT",
    description: "Withdrawal from merchant vault.",
    affectsVaultBalance: true,
  },
  {
    type: "FEE",
    description: "Platform fee charged to merchant.",
    affectsVaultBalance: true,
  },
  {
    type: "FX_CONVERT",
    description: "Conversion between assets.",
    affectsVaultBalance: true,
  },
  {
    type: "ADJUSTMENT",
    description: "Manual balance adjustment.",
    affectsVaultBalance: true,
  },
  {
    type: "BALANCE_OPEN",
    description: "Opening balance entry.",
    affectsVaultBalance: false,
  },
  {
    type: "BALANCE_CLOSE",
    description: "Closing balance entry.",
    affectsVaultBalance: false,
  },
];
