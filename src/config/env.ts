// src/config/env.ts
import dotenv from "dotenv";

dotenv.config();

type Env = {
  NODE_ENV: "development" | "production" | "test";
  PORT: number;
  DATABASE_URL: string;
  LOG_LEVEL: "debug" | "info" | "warn" | "error";

  // Chain RPCs
  TRON_RPC_URL?: string;
  BSC_RPC_URL?: string;
  ETH_RPC_URL?: string;
  BTC_RPC_URL?: string;

  // QPay specific
  APP_NAME: string;
};

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return v;
}

const env: Env = {
  NODE_ENV: (process.env.NODE_ENV as Env["NODE_ENV"]) || "development",
  PORT: parseInt(process.env.PORT || "5400", 10),
  DATABASE_URL: requireEnv("DATABASE_URL"),
  LOG_LEVEL:
    (process.env.LOG_LEVEL as Env["LOG_LEVEL"]) ||
    (process.env.NODE_ENV === "development" ? "debug" : "info"),

  TRON_RPC_URL: process.env.TRON_RPC_URL,
  BSC_RPC_URL: process.env.BSC_RPC_URL,
  ETH_RPC_URL: process.env.ETH_RPC_URL,
  BTC_RPC_URL: process.env.BTC_RPC_URL,

  APP_NAME: process.env.APP_NAME || "QPay Financial OS",
};

export default env;
