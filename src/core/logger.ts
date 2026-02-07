// src/core/logger.ts
import env from "../config/env";

type LogLevel = "debug" | "info" | "warn" | "error";

const levelPriority: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const currentLevel: LogLevel = env.LOG_LEVEL;

function shouldLog(level: LogLevel): boolean {
  return levelPriority[level] >= levelPriority[currentLevel];
}

function baseLog(level: LogLevel, message: string, meta?: unknown) {
  if (!shouldLog(level)) return;

  const payload: Record<string, unknown> = {
    time: new Date().toISOString(),
    level,
    msg: message,
  };

  if (meta !== undefined) {
    payload.meta = meta;
  }

  // Şimdilik console; ileride log servisine taşınır
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(payload));
}

export const logger = {
  debug: (msg: string, meta?: unknown) => baseLog("debug", msg, meta),
  info: (msg: string, meta?: unknown) => baseLog("info", msg, meta),
  warn: (msg: string, meta?: unknown) => baseLog("warn", msg, meta),
  error: (msg: string, meta?: unknown) => baseLog("error", msg, meta),
};
