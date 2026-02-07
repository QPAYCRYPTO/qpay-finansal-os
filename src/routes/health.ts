// src/routes/health.ts
import { Router } from "express";
import prisma from "../core/db/prismaClient";

const router = Router();

// GET /health
router.get("/health", async (_req, res) => {
  try {
    // Basit DB ping
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      ok: true,
      status: "up",
      db: "up",
    });
  } catch (err) {
    console.error("Health check failed", err);
    res.status(500).json({
      ok: false,
      status: "down",
      db: "down",
    });
  }
});

export default router;
