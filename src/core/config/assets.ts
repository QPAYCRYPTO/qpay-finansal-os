// src/core/config/assets.ts
// Tüm coin + chain + precision tanımları buradan gelir.
// Buraya dokunmak = tüm sisteme etki demek.

export type ChainId = "TRON" | "BSC" | "ETH" | "BTC";

export type AssetCode =
  | "USDT_TRC20"
  | "USDT_BEP20"
  | "USDC_ETH"
  | "BTC"
  | "ETH"
  | "BNB";

export interface ChainConfig {
  id: ChainId;
  name: string;
  nativeAsset: AssetCode | null;
  explorerBaseUrl: string;
  defaultConfirmations: number;
}

export interface AssetConfig {
  code: AssetCode;
  symbol: string;
  name: string;
  chain: ChainId;
  decimals: number;
  atomicUnit: string; // ör: "wei", "satoshi"
  isStable: boolean;
}

export const CHAINS: Record<ChainId, ChainConfig> = {
  TRON: {
    id: "TRON",
    name: "TRON",
    nativeAsset: "USDT_TRC20", // gateway açısından bizim ana ürün
    explorerBaseUrl: "https://tronscan.org/#/",
    defaultConfirmations: 20,
  },
  BSC: {
    id: "BSC",
    name: "BNB Smart Chain",
    nativeAsset: "BNB",
    explorerBaseUrl: "https://bscscan.com/",
    defaultConfirmations: 15,
  },
  ETH: {
    id: "ETH",
    name: "Ethereum",
    nativeAsset: "ETH",
    explorerBaseUrl: "https://etherscan.io/",
    defaultConfirmations: 20,
  },
  BTC: {
    id: "BTC",
    name: "Bitcoin",
    nativeAsset: "BTC",
    explorerBaseUrl: "https://mempool.space/",
    defaultConfirmations: 2,
  },
};

export const ASSETS: Record<AssetCode, AssetConfig> = {
  USDT_TRC20: {
    code: "USDT_TRC20",
    symbol: "USDT",
    name: "Tether USD (TRC20)",
    chain: "TRON",
    decimals: 6,
    atomicUnit: "wei", // TRC20 token standardı ERC-20 benzeri
    isStable: true,
  },
  USDT_BEP20: {
    code: "USDT_BEP20",
    symbol: "USDT",
    name: "Tether USD (BEP20)",
    chain: "BSC",
    decimals: 18,
    atomicUnit: "wei",
    isStable: true,
  },
  USDC_ETH: {
    code: "USDC_ETH",
    symbol: "USDC",
    name: "USD Coin (ERC20)",
    chain: "ETH",
    decimals: 6,
    atomicUnit: "wei",
    isStable: true,
  },
  BTC: {
    code: "BTC",
    symbol: "BTC",
    name: "Bitcoin",
    chain: "BTC",
    decimals: 8,
    atomicUnit: "satoshi",
    isStable: false,
  },
  ETH: {
    code: "ETH",
    symbol: "ETH",
    name: "Ethereum",
    chain: "ETH",
    decimals: 18,
    atomicUnit: "wei",
    isStable: false,
  },
  BNB: {
    code: "BNB",
    symbol: "BNB",
    name: "BNB",
    chain: "BSC",
    decimals: 18,
    atomicUnit: "wei",
    isStable: false,
  },
};

export const SUPPORTED_ASSET_CODES: AssetCode[] = Object.keys(
  ASSETS
) as AssetCode[];

export function getAsset(code: AssetCode): AssetConfig {
  const asset = ASSETS[code];
  if (!asset) {
    throw new Error(`Unknown asset code: ${code}`);
  }
  return asset;
}

export function getChain(id: ChainId): ChainConfig {
  const chain = CHAINS[id];
  if (!chain) {
    throw new Error(`Unknown chain id: ${id}`);
  }
  return chain;
}
