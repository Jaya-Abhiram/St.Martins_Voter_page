import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import pinoHttp from "pino-http";
import path from "node:path";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { authRouter } from "./routes/auth";
import { principalRouter } from "./routes/principal";
import { publicRouter } from "./routes/public";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export function createApp() {
  const app = express();

  app.use(
    pinoHttp({
      logger
    })
  );
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true
    })
  );
  app.use(helmet());
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.use("/uploads", express.static(path.join(process.cwd(), "server", "uploads")));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "school-election-management-system" });
  });

  app.use("/api/auth", authRouter);
  app.use("/api/principal", principalRouter);
  app.use("/api/public", publicRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
