// src/core/config/vaults.ts

export type VaultType = "operational" | "treasury" | "risk";

export interface VaultTypeConfig {
  type: VaultType;
  displayName: string;
  description: string;
  sortOrder: number;
}

export const VAULT_TYPES: VaultTypeConfig[] = [
  {
    type: "operational",
    displayName: "Operational Vault",
    description: "Day-to-day payments and refunds.",
    sortOrder: 10,
  },
  {
    type: "treasury",
    displayName: "Treasury Vault",
    description: "Longer-term holdings and settlements.",
    sortOrder: 11,
  },
  {
    type: "risk",
    displayName: "Risk Vault",
    description: "Flagged funds and disputes.",
    sortOrder: 12,
  },
];
