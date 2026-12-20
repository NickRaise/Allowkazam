import type { FastifyServerOptions } from "fastify";
import type { Config } from "../load-config.js";

/** The object form of Fastify's `logger` option (pino options), without the `true`/`false` shorthand. */
type LoggerOptions = Exclude<
  NonNullable<FastifyServerOptions["logger"]>,
  boolean
>;

/**
 * Path of variables to be exclude from Pino logs
 */
const redactVariables = ["x-api-key", "authorization", "cookie"].flatMap(e => [
  `["${e}"]`,
  `*["${e}"]`,
  `*.*["${e}"]`
]);

/**
 * Fastify `logger` options. Development pipes logs through pino-pretty (a dev dependency,
 * run in a worker thread); production and test write plain JSON lines to stdout.
 */
export function buildLoggerOptions(config: Config): LoggerOptions {
  const baseConfig = {
    level: config.LOG_LEVEL,
    redact: redactVariables,
  };
  if (config.NODE_ENV === "development") {
    return {
      ...baseConfig,
      transport: {
        target: "pino-pretty",
        options: {
          translateTime: "HH:MM:ss Z",
          ignore: "pid,hostname",
        },
      },
    };
  }
  return baseConfig;
}
