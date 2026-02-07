// src/core/config/chains.ts

export type ChainId = "TRON" | "BSC" | "ETH" | "BTC";

export interface ChainConfig {
  id: ChainId;
  displayName: string;
  nativeSymbol: string;
  confirmationsRequired: number;
  avgBlockTimeSeconds: number;
  explorerBaseUrl: string;
  isEvm: boolean;
  isActive: boolean;
  sortOrder: number;
}

export const CHAINS: ChainConfig[] = [
  {
    id: "TRON",
    displayName: "TRON",
    nativeSymbol: "TRX",
    confirmationsRequired: 20,
    avgBlockTimeSeconds: 3,
    explorerBaseUrl: "https://tronscan.org/#",
    isEvm: false,
    isActive: true,
    sortOrder: 10,
  },
  {
    id: "BSC",
    displayName: "BNB Smart Chain",
    nativeSymbol: "BNB",
    confirmationsRequired: 15,
    avgBlockTimeSeconds: 3,
    explorerBaseUrl: "https://bscscan.com",
    isEvm: true,
    isActive: true,
    sortOrder: 11,
  },
  {
    id: "ETH",
    displayName: "Ethereum",
    nativeSymbol: "ETH",
    confirmationsRequired: 16,
    avgBlockTimeSeconds: 12,
    explorerBaseUrl: "https://etherscan.io",
    isEvm: true,
    isActive: true,
    sortOrder: 12,
  },
  {
    id: "BTC",
    displayName: "Bitcoin",
    nativeSymbol: "BTC",
    confirmationsRequired: 2,
    avgBlockTimeSeconds: 600,
    explorerBaseUrl: "https://mempool.space",
    isEvm: false,
    isActive: true,
    sortOrder: 20,
  },
];
