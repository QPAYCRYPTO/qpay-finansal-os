// src/core/logging/logger.ts

type LogLevel = "debug" | "info" | "warn" | "error";

const LEVELS: LogLevel[] = ["debug", "info", "warn", "error"];

function envLogLevel(): LogLevel {
  const raw = process.env.LOG_LEVEL?.toLowerCase() as LogLevel | undefined;
  if (raw && LEVELS.includes(raw)) return raw;
  return process.env.NODE_ENV === "production" ? "info" : "debug";
}

const CURRENT_LEVEL = envLogLevel();

function shouldLog(level: LogLevel) {
  return LEVELS.indexOf(level) >= LEVELS.indexOf(CURRENT_LEVEL);
}

function format(level: LogLevel, message: string, meta?: unknown) {
  const time = new Date().toISOString();
  const base = `[${time}] [${level.toUpperCase()}] ${message}`;
  if (meta === undefined) return base;
  try {
    return `${base} ${JSON.stringify(meta)}`;
  } catch {
    return `${base} [meta:unserializable]`;
  }
}

export const logger = {
  debug(message: string, meta?: unknown) {
    if (!shouldLog("debug")) return;
    console.debug(format("debug", message, meta));
  },
  info(message: string, meta?: unknown) {
    if (!shouldLog("info")) return;
    console.info(format("info", message, meta));
  },
  warn(message: string, meta?: unknown) {
    if (!shouldLog("warn")) return;
    console.warn(format("warn", message, meta));
  },
  error(message: string, meta?: unknown) {
    if (!shouldLog("error")) return;
    console.error(format("error", message, meta));
  },
};
