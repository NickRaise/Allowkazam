import { describe, expect, it } from "vitest";
import { loadConfig } from "../load-config.js";
import { buildLoggerOptions } from "./logger.js";

const base = {
  DATABASE_URL: "postgresql://gateway_user:gateway_pass@localhost:5432/gateway_db",
  REDIS_URL: "redis://localhost:6379",
};

describe("buildLoggerOptions", () => {
  it("pretty-prints with pino-pretty in development", () => {
    const options = buildLoggerOptions(loadConfig({ ...base, NODE_ENV: "development" }));
    expect(options.transport).toMatchObject({ target: "pino-pretty" });
  });

  it.each(["production", "test"])("writes plain JSON (no transport) in %s", (env) => {
    const options = buildLoggerOptions(loadConfig({ ...base, NODE_ENV: env }));
    expect(options.transport).toBeUndefined();
  });

  it("takes the level from LOG_LEVEL", () => {
    expect(buildLoggerOptions(loadConfig({ ...base, LOG_LEVEL: "warn" })).level).toBe("warn");
    expect(
      buildLoggerOptions(loadConfig({ ...base, NODE_ENV: "production", LOG_LEVEL: "debug" })).level,
    ).toBe("debug");
  });
});
