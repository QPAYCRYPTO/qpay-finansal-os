// src/middleware/errorHandler.ts
import type { Request, Response, NextFunction } from "express";
import { isAppError, AppError } from "../core/errors";
import { logger } from "../core/logger";
import env from "../config/env";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (isAppError(err)) {
    logger.warn("app_error", {
      message: err.message,
      code: err.code,
      statusCode: err.statusCode,
      details: err.details,
    });

    const payload: Record<string, unknown> = {
      ok: false,
      error: {
        message: err.message,
        code: err.code,
      },
    };

    if (env.NODE_ENV === "development" && err.details) {
      payload.error_details = err.details;
    }

    return res.status(err.statusCode).json(payload);
  }

  const unknownErr = err as Error;
  logger.error("unhandled_error", {
    message: unknownErr?.message,
    stack: unknownErr?.stack,
  });

  const payload: Record<string, unknown> = {
    ok: false,
    error: {
      message: "Internal server error",
      code: "INTERNAL_ERROR",
    },
  };

  if (env.NODE_ENV === "development") {
    payload.error_details = {
      message: unknownErr?.message,
      stack: unknownErr?.stack,
    };
  }

  return res.status(500).json(payload);
}
