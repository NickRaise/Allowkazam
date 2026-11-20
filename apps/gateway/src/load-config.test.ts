import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "./load-config.js";

const valid = {
  DATABASE_URL: "postgresql://gateway_user:gateway_pass@localhost:5432/gateway_db",
  REDIS_URL: "redis://localhost:6379",
};

describe("loadConfig", () => {
  it("applies defaults and coerces PORT from text to a number", () => {
    const config = loadConfig({ ...valid, PORT: "4000" });
    expect(config.PORT).toBe(4000);
    expect(config.NODE_ENV).toBe("development");
    expect(config.LOG_LEVEL).toBe("info");
    expect(loadConfig(valid).PORT).toBe(3001);
  });

  it("reports every bad variable at once, not just the first", () => {
    try {
      loadConfig({ PORT: "abc" });
      expect.unreachable("loadConfig should have thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(ConfigError);
      const problems = (err as ConfigError).problems.join("\n");
      expect(problems).toContain("DATABASE_URL: Required");
      expect(problems).toContain("REDIS_URL: Required");
      expect(problems).toContain("PORT:");
    }
  });
});
