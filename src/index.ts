// src/index.ts
import { startServer } from "./core/server";
import { testDbConnection } from "./core/prisma";
import { logger } from "./core/logger";

async function main() {
  try {
    await testDbConnection();
    startServer();
  } catch (err) {
    logger.error("startup_failed", err);
    process.exit(1);
  }
}

void main();
