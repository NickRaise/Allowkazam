import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import { loadConfig } from "./load-config.js";

const config = loadConfig({
  DATABASE_URL: "postgresql://gateway_user:gateway_pass@localhost:5432/gateway_db",
  REDIS_URL: "redis://localhost:6379",
  LOG_LEVEL: "silent",
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("buildApp", () => {
  let app: FastifyInstance;

  beforeEach(() => {
    app = buildApp(config);
  });

  afterEach(async () => {
    await app.close();
  });

  it("serves requests through inject() without opening a port", async () => {
    const res = await app.inject({ method: "GET", url: "/" });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ hello: "world mate" });
    expect(app.server.listening).toBe(false);
  });

  describe("request IDs", () => {
    it("echoes a valid incoming X-Request-Id", async () => {
      const res = await app.inject({ url: "/", headers: { "x-request-id": "test-123" } });
      expect(res.headers["x-request-id"]).toBe("test-123");
    });

    it("returns a generated UUID when none is sent", async () => {
      const res = await app.inject({ url: "/" });
      expect(res.headers["x-request-id"]).toMatch(UUID);
    });

    it("replaces an invalid incoming ID with a UUID", async () => {
      const res = await app.inject({ url: "/", headers: { "x-request-id": "bad id with spaces" } });
      expect(res.headers["x-request-id"]).toMatch(UUID);
    });

    it("sets the header on 404s too", async () => {
      const res = await app.inject({ url: "/nope", headers: { "x-request-id": "test-404" } });
      expect(res.statusCode).toBe(404);
      expect(res.headers["x-request-id"]).toBe("test-404");
    });
  });
});
