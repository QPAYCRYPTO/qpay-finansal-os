// src/core/config/time.ts
// Zaman & timezone standartları

export const DEFAULT_TIMEZONE = "UTC";

export const SUPPORTED_TIMEZONES = [
  "UTC",
  "Europe/Istanbul",
  "Asia/Dubai",
  "Asia/Riyadh",
  "Asia/Qatar",
  "Asia/Singapore",
  "Asia/Hong_Kong",
  "America/Sao_Paulo",
  "Europe/Berlin",
  "Europe/Paris",
];

export const ISO_DATE_FORMAT = "YYYY-MM-DD";
export const ISO_DATETIME_FORMAT = "YYYY-MM-DDTHH:mm:ss[Z]";

export function normalizeToUtc(date: Date | string): Date {
  if (date instanceof Date) return new Date(date.toISOString());
  return new Date(date);
}
