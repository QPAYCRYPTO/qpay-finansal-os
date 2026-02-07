// src/routes/debug.ts
import { Router } from "express";
import { prisma } from "../core/db/prismaClient";

const router = Router();

/**
 * GET /debug/assets
 * İlk 20 asset kaydını döner (sadece code + symbol).
 */
router.get("/debug/assets", async (_req, res) => {
  try {
    const assets = await prisma.asset.findMany({ take: 20 });

    return res.json({
      ok: true,
      data: assets.map((a) => ({
        code: a.code,
        symbol: a.symbol,
      })),
    });
  } catch (err) {
    console.error("[debug.routes] GET /debug/assets error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Assets okunurken hata oluştu" },
    });
  }
});

/**
 * POST /debug/seed-test-asset
 * - Basit test chain + asset kaydı oluşturur (idempotent).
 * - Faz-3 için sadece geliştirme amaçlı.
 */
router.post("/debug/seed-test-asset", async (_req, res) => {
  try {
    // 1) BSC chain'i yoksa oluştur
    const chain = await prisma.chain.upsert({
      where: { code: "BSC" },
      update: {},
      create: {
        code: "BSC",
        name: "Binance Smart Chain",
        nativeSymbol: "BNB",
      },
    });

    // 2) USDT_BSC asset'i yoksa oluştur
    const asset = await prisma.asset.upsert({
      where: { code: "USDT_BSC" },
      update: {},
      create: {
        code: "USDT_BSC",
        symbol: "USDT",
        name: "Tether USD (BSC)",
        chainId: chain.id,
        decimals: 6,
        isStable: true,
        isActive: true,
      },
    });

    return res.json({
      ok: true,
      data: {
        chain: {
          code: chain.code,
          name: chain.name,
        },
        asset: {
          code: asset.code,
          symbol: asset.symbol,
          name: asset.name,
          decimals: asset.decimals,
        },
      },
    });
  } catch (err) {
    console.error("[debug.routes] POST /debug/seed-test-asset error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Test asset seed edilirken hata oluştu" },
    });
  }
});

export default router;
