// QPay Financial OS - Market Matrix
// Region ↔ Languages ↔ Assets/Chains

import { RegionCode, REGIONS } from "./regions";
import { LanguageCode, LANGUAGES } from "./languages";
import { AssetCode, ASSETS } from "./assets";
import { ChainCode } from "./chains";

export interface MarketProfile {
  region: RegionCode;
  languages: LanguageCode[];
  defaultLanguage: LanguageCode;
  supportedAssets: AssetCode[];
  defaultAsset: AssetCode;
  defaultChain: ChainCode;
}

export const MARKET_MATRIX: Record<RegionCode, MarketProfile> = {
  UAE: {
    region: "UAE",
    languages: ["en", "ar"],
    defaultLanguage: "en",
    supportedAssets: ["USDT_TRC20", "BTC", "ETH"],
    defaultAsset: "USDT_TRC20",
    defaultChain: "TRON",
  },
  QATAR: {
    region: "QATAR",
    languages: ["en", "ar"],
    defaultLanguage: "en",
    supportedAssets: ["USDT_TRC20", "BTC", "ETH"],
    defaultAsset: "USDT_TRC20",
    defaultChain: "TRON",
  },
  KSA: {
    region: "KSA",
    languages: ["en", "ar"],
    defaultLanguage: "ar",
    supportedAssets: ["USDT_TRC20", "BTC", "ETH"],
    defaultAsset: "USDT_TRC20",
    defaultChain: "TRON",
  },
  TR: {
    region: "TR",
    languages: ["tr", "en"],
    defaultLanguage: "tr",
    supportedAssets: ["USDT_BEP20", "BNB", "BTC", "ETH"],
    defaultAsset: "USDT_BEP20",
    defaultChain: "BSC",
  },
  SG: {
    region: "SG",
    languages: ["en"],
    defaultLanguage: "en",
    supportedAssets: ["USDC_ETH", "BTC", "ETH"],
    defaultAsset: "USDC_ETH",
    defaultChain: "ETH",
  },
  HK: {
    region: "HK",
    languages: ["en"],
    defaultLanguage: "en",
    supportedAssets: ["USDT_TRC20", "USDC_ETH", "BTC", "ETH"],
    defaultAsset: "USDT_TRC20",
    defaultChain: "TRON",
  },
  BR: {
    region: "BR",
    languages: ["pt", "en"],
    defaultLanguage: "pt",
    supportedAssets: ["USDT_BEP20", "BTC", "ETH"],
    defaultAsset: "USDT_BEP20",
    defaultChain: "BSC",
  },
  EU: {
    region: "EU",
    languages: ["en"],
    defaultLanguage: "en",
    supportedAssets: ["USDC_ETH", "BTC", "ETH"],
    defaultAsset: "USDC_ETH",
    defaultChain: "ETH",
  },
};

// Helper örneği: merchant region’una göre defaultları çekmek
export function getDefaultMarketProfile(region: RegionCode): MarketProfile {
  return MARKET_MATRIX[region];
}
