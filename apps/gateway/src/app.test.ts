import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import { loadConfig } from "./load-config.js";

const config = loadConfig({
  DATABASE_URL: "postgresql://gateway_user:gateway_pass@localhost:5432/gateway_db",
  REDIS_URL: "redis://localhost:6379",
  LOG_LEVEL: "silent",
});

describe("buildApp", () => {
  const app = buildApp(config);

  afterEach(async () => {
    await app.close();
  });

  it("serves requests through inject() without opening a port", async () => {
    const res = await app.inject({ method: "GET", url: "/" });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ hello: "world mate" });
    expect(app.server.listening).toBe(false);
  });
});
