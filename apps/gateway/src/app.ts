import Fastify, { type FastifyInstance } from "fastify";
import type { Config } from "./load-config.js";

/**
 * Create and configure the Fastify app without listening on a port.
 * Tests call this directly and use `app.inject()`; `server.ts` calls it and then listens.
 */
export function buildApp(config: Config): FastifyInstance {
  const app = Fastify({
    logger: { level: config.LOG_LEVEL },
  });

  app.get("/", () => {
    return { hello: "world mate" };
  });

  return app;
}
