import { randomUUID } from "node:crypto";
import type { IncomingMessage } from "node:http";

/** Header used to accept a caller's request ID and to return ours. Node lowercases incoming header names. */
export const REQUEST_ID_HEADER = "x-request-id";

/**
 * What an incoming request ID may look like. Anything else (too long, spaces, newlines,
 * commas from a repeated header) is ignored, so a caller can't inject junk into our logs.
 */
const VALID_REQUEST_ID = /^[A-Za-z0-9._:-]{1,128}$/;

/**
 * Fastify `genReqId`: reuse the caller's X-Request-Id when it is valid, so one ID follows the
 * request across systems; otherwise generate a UUID. Fastify's own `requestIdHeader` is left
 * off because it accepts any value without validation.
 */
export function genReqId(req: IncomingMessage): string {
  const incoming = req.headers[REQUEST_ID_HEADER];
  if (typeof incoming === "string" && VALID_REQUEST_ID.test(incoming)) {
    return incoming;
  }
  return randomUUID();
}
