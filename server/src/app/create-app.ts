import express, { type Express, type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { randomUUID } from "node:crypto";
import { pinoHttp } from "pino-http";
import pino from "pino";
import type { PrismaClient } from "@prisma/client";
import { logRingBufferStream } from "../lib/log-stream.js";
import { healthRouter } from "../modules/health/health.routes.js";
import { createAuthRouter } from "../modules/auth/auth.routes.js";
import { createEventRouter } from "../modules/event/event.routes.js";
import { createRegistrationRouter } from "../modules/registration/registration.routes.js";
import { createIdentityRouter } from "../modules/registration/identity.routes.js";
import { createUploadsRouter } from "../modules/uploads/uploads.routes.js";
import { createPaymentRouter } from "../modules/payments/payment.routes.js";
import { createPassRouter } from "../modules/pass/pass.routes.js";
import { createAttendanceRouter } from "../modules/attendance/attendance.routes.js";
import { createDashboardRouter } from "../modules/admin/dashboard.routes.js";
import { createAdminRegistrationsRouter } from "../modules/admin/registrations.routes.js";
import { createAdminSettingsRouter } from "../modules/admin/settings.routes.js";
import { createAdminCredentialsRouter } from "../modules/admin/credentials.routes.js";
import { createAdminLogsRouter } from "../modules/admin/logs.routes.js";
import { createAdminSystemRouter } from "../modules/admin/system.routes.js";
import { createVolunteerRouter } from "../modules/volunteers/volunteer.routes.js";
import { createExportsRouter } from "../modules/exports/exports.routes.js";
import { createAuditLogRouter } from "../modules/audit/audit.routes.js";
import { createQrDownloadRouter } from "../modules/qr-download/qr-download.routes.js";
import { createMyPeopleRouter } from "../modules/registration/my-people.routes.js";
import { createQrImageRouter } from "../modules/qr-image/qr-image.routes.js";
import { createHelpDeskRouter } from "../modules/help-desk/help-desk.routes.js";
import type { Env } from "./config/env.js";

export function createApp(env: Env, prisma: PrismaClient): Express {
  const app = express();

  // The app is only ever reached through exactly one proxy hop (Caddy, on the same Docker host/
  // network) — Cloudflare Tunnel forwards to Caddy, which reverse-proxies to this app. Without this,
  // express-rate-limit (v7+) hard-throws whenever it sees an X-Forwarded-For header (added by Caddy)
  // while trust proxy is unset, breaking every rate-limited route in production.
  app.set("trust proxy", 1);

  app.disable("x-powered-by");
  app.use(
    pinoHttp({
      genReqId: (req) => req.headers["x-request-id"]?.toString() ?? randomUUID(),
      redact: ["req.headers.authorization", "req.headers.cookie"],
      level: env.NODE_ENV === "test" ? "silent" : "info",
      stream: pino.multistream([{ stream: process.stdout }, { stream: logRingBufferStream }])
    })
  );
  app.use(
    helmet({
      // The frontend (Vercel / custom domain) loads QR images and downloadable assets from this API origin.
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );
  const normalizeOrigin = (value: string): string =>
    value
      .trim()
      .replace(/^["']|["']$/g, "")
      .replace(/\/+$/, "");

  const allowedOrigins = Array.from(
    new Set(
      [env.FRONTEND_ORIGIN, ...env.CORS_ORIGINS.split(",")]
        .map(normalizeOrigin)
        .filter((origin) => origin.length > 0)
    )
  );
  const allowedOriginMatchers = allowedOrigins.map((origin) =>
    origin.includes("*")
      ? new RegExp(`^${origin.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`)
      : origin
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalizedRequestOrigin = normalizeOrigin(origin);
        const allowed = allowedOriginMatchers.some((matcher) =>
          typeof matcher === "string"
            ? matcher === normalizedRequestOrigin
            : matcher.test(normalizedRequestOrigin)
        );
        callback(null, allowed);
      },
      credentials: true,
      optionsSuccessStatus: 204
    })
  );
  app.use(express.json({ limit: "1mb" }));

  app.use("/api/v1", healthRouter);
  app.use("/api/v1", createAuthRouter(prisma, env));
  app.use("/api/v1", createEventRouter(prisma, env));
  app.use("/api/v1", createRegistrationRouter(prisma, env));
  app.use("/api/v1", createIdentityRouter(prisma, env));
  app.use("/api/v1", createUploadsRouter(prisma, env));
  app.use("/api/v1", createPaymentRouter(prisma, env));
  app.use("/api/v1", createPassRouter(prisma, env));
  app.use("/api/v1", createAttendanceRouter(prisma, env));
  app.use("/api/v1", createDashboardRouter(prisma, env));
  app.use("/api/v1", createAdminRegistrationsRouter(prisma, env));
  app.use("/api/v1", createAdminSettingsRouter(prisma, env));
  app.use("/api/v1", createAdminCredentialsRouter(prisma, env));
  app.use("/api/v1", createAdminLogsRouter(prisma, env));
  app.use("/api/v1", createAdminSystemRouter(prisma, env));
  app.use("/api/v1", createVolunteerRouter(prisma, env));
  app.use("/api/v1", createExportsRouter(prisma, env));
  app.use("/api/v1", createAuditLogRouter(prisma, env));
  app.use("/api/v1", createQrDownloadRouter(prisma, env));
  app.use("/api/v1", createMyPeopleRouter(prisma, env));
  app.use("/api/v1", createQrImageRouter());
  app.use("/api/v1", createHelpDeskRouter(prisma, env));

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      code: "NOT_FOUND",
      message: "Route not found",
      details: null,
      requestId: res.getHeader("x-request-id") ?? null
    });
  });

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    // body-parser (JSON/urlencoded) throws its own errors for a malformed request body — these
    // are client mistakes (invalid JSON, oversized payload), not server failures, and were
    // previously falling through to a generic 500 here instead of a proper 400.
    if (err && typeof err === "object" && "type" in err && typeof (err as { type: unknown }).type === "string") {
      const bodyParserErr = err as { type: string; status?: number; statusCode?: number };
      if (bodyParserErr.type.startsWith("entity.") || bodyParserErr.type.startsWith("request.")) {
        const status = bodyParserErr.status ?? bodyParserErr.statusCode ?? 400;
        res.status(status).json({
          code: "INVALID_REQUEST_BODY",
          message: "The request body could not be parsed.",
          details: null,
          requestId: req.id ?? null
        });
        return;
      }
    }

    console.error("RAW UNHANDLED ERROR", err);
    req.log?.error({ err }, "unhandled error");
    res.status(500).json({
      code: "INTERNAL_ERROR",
      message: "Unexpected server error",
      details: null,
      requestId: req.id ?? null
    });
  });

  return app;
}
