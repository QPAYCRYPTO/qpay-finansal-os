// src/core/config/currencies.ts

export type FiatCurrencyCode =
  | "USD"
  | "EUR"
  | "AED"
  | "SAR"
  | "TRY"
  | "BRL";

export interface CurrencyConfig {
  code: FiatCurrencyCode;
  symbol: string;
  displayName: string;
  decimals: number;
  isDefault: boolean;
  sortOrder: number;
}

export const CURRENCIES: CurrencyConfig[] = [
  {
    code: "USD",
    symbol: "$",
    displayName: "US Dollar",
    decimals: 2,
    isDefault: true,
    sortOrder: 10,
  },
  {
    code: "EUR",
    symbol: "€",
    displayName: "Euro",
    decimals: 2,
    isDefault: false,
    sortOrder: 11,
  },
  {
    code: "AED",
    symbol: "د.إ",
    displayName: "UAE Dirham",
    decimals: 2,
    isDefault: false,
    sortOrder: 12,
  },
  {
    code: "SAR",
    symbol: "﷼",
    displayName: "Saudi Riyal",
    decimals: 2,
    isDefault: false,
    sortOrder: 13,
  },
  {
    code: "TRY",
    symbol: "₺",
    displayName: "Türk Lirası",
    decimals: 2,
    isDefault: false,
    sortOrder: 14,
  },
  {
    code: "BRL",
    symbol: "R$",
    displayName: "Brazilian Real",
    decimals: 2,
    isDefault: false,
    sortOrder: 15,
  },
];
