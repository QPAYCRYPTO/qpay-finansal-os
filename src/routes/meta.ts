// src/routes/meta.ts
import { Router } from "express";
import prisma from "../core/db/prismaClient";

const router = Router();

// GET /meta/bootstrap
// Frontend ilk açılışta buradan:
// - languages
// - regions
// - chains
// - assets
// alacak.
router.get("/meta/bootstrap", async (_req, res) => {
  try {
    const [languages, regions, chains, assets] = await Promise.all([
      prisma.language.findMany({
        where: { enabled: true },
        orderBy: { id: "asc" },
      }),
      prisma.region.findMany({
        where: { enabled: true },
        orderBy: { id: "asc" },
      }),
      prisma.chain.findMany({
        where: { enabled: true },
        orderBy: { id: "asc" },
      }),
      prisma.asset.findMany({
        where: { enabled: true },
        orderBy: { id: "asc" },
      }),
    ]);

    res.json({
      ok: true,
      data: {
        languages,
        regions,
        chains,
        assets,
      },
    });
  } catch (err) {
    console.error("Error in /meta/bootstrap", err);
    res.status(500).json({
      ok: false,
      error: { message: "Failed to load bootstrap meta" },
    });
  }
});

export default router;
