// src/core/server.ts
import express from "express";
import cors from "cors";
import helmet from "helmet";
import env from "../config/env";
import { requestLogger } from "../middleware/requestLogger";
import { errorHandler } from "../middleware/errorHandler";
import { rootRouter } from "../routes";
import { logger } from "./logger";

export function createServer() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use(requestLogger);

  app.use("/api", rootRouter);

  app.use(errorHandler);

  return app;
}

export function startServer() {
  const app = createServer();

  app.listen(env.PORT, () => {
    logger.info("server_started", {
      port: env.PORT,
      env: env.NODE_ENV,
      appName: env.APP_NAME,
    });
  });
}
