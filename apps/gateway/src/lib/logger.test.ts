import Fastify from "fastify";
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

describe("secret redaction", () => {
  /** Fake secrets: if any of these strings shows up in a log line, redaction failed. */
  const headers = {
    authorization: "Bearer secret-auth",
    "x-api-key": "secret-api-key",
    cookie: "session=secret-cookie",
    "user-agent": "test-agent",
  };

  /**
   * A real logger built from our options, writing to an array we can read instead of stdout.
   * Production config, so there is no pino-pretty transport in the way.
   */
  function captureLogs() {
    const lines: Record<string, unknown>[] = [];
    const app = Fastify({
      logger: {
        ...buildLoggerOptions(loadConfig({ ...base, NODE_ENV: "production" })),
        stream: { write: (line: string) => lines.push(JSON.parse(line)) },
      },
    });
    return { log: app.log, lines };
  }

  it.each([
    ["headers logged as the whole object", (h: typeof headers) => h, (line: Record<string, unknown>) => line],
    ["headers nested one level down", (h: typeof headers) => ({ headers: h }), (line: Record<string, unknown>) => line.headers],
  ])("hides secret headers when %s", (_name, wrap, unwrap) => {
    const { log, lines } = captureLogs();

    log.info(wrap(headers), "debugging");

    expect(lines).toHaveLength(1);
    const logged = unwrap(lines[0]!) as Record<string, unknown>;
    expect(logged).toMatchObject({
      authorization: "[Redacted]",
      "x-api-key": "[Redacted]",
      cookie: "[Redacted]",
      // A harmless header must survive: proves we redact only secrets, not everything.
      "user-agent": "test-agent",
    });
    // Belt and braces: no secret value anywhere in the line, whatever its shape.
    expect(JSON.stringify(lines[0])).not.toContain("secret-");
  });
});
