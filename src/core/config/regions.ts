// src/core/config/regions.ts
// Bölge + dil + fiat + default asset mapping

import type { AssetCode } from "./assets";

export type LanguageCode = "en" | "ar" | "tr" | "pt";

export type RegionCode =
  | "UAE"
  | "KSA"
  | "QAT"
  | "TR"
  | "SG"
  | "HK"
  | "BR"
  | "EU";

export interface RegionConfig {
  code: RegionCode;
  name: string;
  cities: string[];
  primaryFiat: string; // yerel para
  supportedFiats: string[]; // yerel + USD + EUR gibi
  defaultLanguage: LanguageCode;
  supportedLanguages: LanguageCode[];
  defaultStableAsset: AssetCode;
}

export const REGIONS: Record<RegionCode, RegionConfig> = {
  UAE: {
    code: "UAE",
    name: "United Arab Emirates",
    cities: ["Dubai", "Abu Dhabi"],
    primaryFiat: "AED",
    supportedFiats: ["AED", "USD", "EUR"],
    defaultLanguage: "en",
    supportedLanguages: ["en", "ar"],
    defaultStableAsset: "USDT_TRC20",
  },
  KSA: {
    code: "KSA",
    name: "Saudi Arabia",
    cities: ["Riyadh", "Jeddah"],
    primaryFiat: "SAR",
    supportedFiats: ["SAR", "USD", "EUR"],
    defaultLanguage: "ar",
    supportedLanguages: ["ar", "en"],
    defaultStableAsset: "USDT_TRC20",
  },
  QAT: {
    code: "QAT",
    name: "Qatar",
    cities: ["Doha"],
    primaryFiat: "QAR",
    supportedFiats: ["QAR", "USD", "EUR"],
    defaultLanguage: "en",
    supportedLanguages: ["en", "ar"],
    defaultStableAsset: "USDT_TRC20",
  },
  TR: {
    code: "TR",
    name: "Türkiye",
    cities: ["İstanbul", "Ankara", "İzmir"],
    primaryFiat: "TRY",
    supportedFiats: ["TRY", "USD", "EUR"],
    defaultLanguage: "tr",
    supportedLanguages: ["tr", "en"],
    defaultStableAsset: "USDT_BEP20",
  },
  SG: {
    code: "SG",
    name: "Singapore",
    cities: ["Singapore"],
    primaryFiat: "SGD",
    supportedFiats: ["SGD", "USD", "EUR"],
    defaultLanguage: "en",
    supportedLanguages: ["en"],
    defaultStableAsset: "USDC_ETH",
  },
  HK: {
    code: "HK",
    name: "Hong Kong",
    cities: ["Hong Kong"],
    primaryFiat: "HKD",
    supportedFiats: ["HKD", "USD", "EUR"],
    defaultLanguage: "en",
    supportedLanguages: ["en", "zh" as LanguageCode],
    defaultStableAsset: "USDT_TRC20",
  },
  BR: {
    code: "BR",
    name: "Brazil",
    cities: ["São Paulo", "Rio de Janeiro"],
    primaryFiat: "BRL",
    supportedFiats: ["BRL", "USD", "EUR"],
    defaultLanguage: "pt",
    supportedLanguages: ["pt", "en"],
    defaultStableAsset: "USDT_BEP20",
  },
  EU: {
    code: "EU",
    name: "European Union",
    cities: ["Berlin", "Paris"],
    primaryFiat: "EUR",
    supportedFiats: ["EUR", "USD"],
    defaultLanguage: "en",
    supportedLanguages: ["en"],
    defaultStableAsset: "USDC_ETH",
  },
};

export const SUPPORTED_REGIONS: RegionCode[] = Object.keys(
  REGIONS
) as RegionCode[];

export function getRegion(code: RegionCode): RegionConfig {
  const region = REGIONS[code];
  if (!region) {
    throw new Error(`Unknown region code: ${code}`);
  }
  return region;
}
