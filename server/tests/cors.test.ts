import { describe, expect, it } from "vitest";
import request from "supertest";
import type { PrismaClient } from "@prisma/client";
import { createApp } from "../src/app/create-app.js";
import { loadEnv, resetEnvCacheForTests } from "../src/app/config/env.js";
import { testEnv } from "./helpers/test-env.js";

const fakePrisma = {} as PrismaClient;

describe("CORS & Cross-Origin headers", () => {
  it("allows normalized CORS_ORIGINS, wildcards, and FRONTEND_ORIGIN with cross-origin CORP", async () => {
    resetEnvCacheForTests();
    const env = loadEnv(
      testEnv({
        FRONTEND_ORIGIN: "https://dandiya.acharyahabba.com/",
        CORS_ORIGINS: "https://*.vercel.app, http://localhost:5173/"
      })
    );
    const app = createApp(env, fakePrisma);

    const resPrimary = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://dandiya.acharyahabba.com");
    expect(resPrimary.status).toBe(200);
    expect(resPrimary.headers["access-control-allow-origin"]).toBe("https://dandiya.acharyahabba.com");
    expect(resPrimary.headers["access-control-allow-credentials"]).toBe("true");
    expect(resPrimary.headers["cross-origin-resource-policy"]).toBe("cross-origin");

    const resVercel = await request(app)
      .options("/api/v1/event/config")
      .set("Origin", "https://dandiya-reg.vercel.app")
      .set("Access-Control-Request-Method", "GET");
    expect(resVercel.status).toBe(204);
    expect(resVercel.headers["access-control-allow-origin"]).toBe("https://dandiya-reg.vercel.app");

    const resDisallowed = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://evil.example.com");
    expect(resDisallowed.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
