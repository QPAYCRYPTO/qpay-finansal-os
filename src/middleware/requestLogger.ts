// src/middleware/requestLogger.ts
import type { Request, Response, NextFunction } from "express";
import { logger } from "../core/logger";

export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const start = Date.now();
  const { method, originalUrl } = req;

  res.on("finish", () => {
    const duration = Date.now() - start;
    const { statusCode } = res;

    logger.info("http_request", {
      method,
      path: originalUrl,
      statusCode,
      durationMs: duration,
    });
  });

  next();
}
