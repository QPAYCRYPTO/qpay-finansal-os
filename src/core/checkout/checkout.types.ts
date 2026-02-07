// src/core/checkout/checkout.types.ts

export type NewCheckoutInput = {
  merchantId: string;        // şimdilik body'den alacağız, sonra auth'tan
  amountAtomic: bigint;      // atomik birim (ör: 1 USDT = 1_000_000)
  currency: string;          // TRY / USD / BRL / AED / EUR
  assetCode: string;         // USDT_TRC20 / USDT_BEP20 / USDC_ETH / BTC / ETH / BNB
  chainCode: string;         // TRON / BSC / ETH / BTC
  expiresAt?: Date | null;
  callbackUrl?: string | null;
  metadata?: Record<string, unknown> | null;
};
