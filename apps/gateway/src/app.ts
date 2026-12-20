import Fastify, { type FastifyInstance } from "fastify";
import { buildLoggerOptions } from "./lib/logger.js";
import { genReqId, REQUEST_ID_HEADER } from "./lib/request-id.js";
import type { Config } from "./load-config.js";

/**
 * Create and configure the Fastify app without listening on a port.
 * Tests call this directly and use `app.inject()`; `server.ts` calls it and then listens.
 */
export function buildApp(config: Config): FastifyInstance {
  const app = Fastify({
    logger: buildLoggerOptions(config),
    // We read X-Request-Id ourselves in genReqId (with validation), so Fastify must not.
    requestIdHeader: false,
    genReqId,
  });

  // Root-level hook: runs for every route, child plugins and 404s included.
  app.addHook("onRequest", async (request, reply) => {
    reply.header(REQUEST_ID_HEADER, request.id);
  });

  app.get("/", () => {
    return { hello: "world mate" };
  });

  return app;
}
