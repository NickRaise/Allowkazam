import type { IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import { genReqId } from "./request-id.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function requestWith(value?: string | string[]): IncomingMessage {
  const headers = value === undefined ? {} : { "x-request-id": value };
  return { headers } as IncomingMessage;
}

describe("genReqId", () => {
  it.each(["test-123", "abc.DEF_9:0", "a".repeat(128)])("keeps a valid incoming ID: %s", (id) => {
    expect(genReqId(requestWith(id))).toBe(id);
  });

  it("generates a UUID when the header is missing", () => {
    expect(genReqId(requestWith())).toMatch(UUID);
  });

  it.each([
    ["empty", ""],
    ["too long", "a".repeat(129)],
    ["a space", "abc 123"],
    ["a newline", "abc\n{\"level\":60}"],
    ["a comma (repeated header)", "abc, def"],
  ])("generates a UUID when the incoming ID has %s", (_, id) => {
    expect(genReqId(requestWith(id))).toMatch(UUID);
  });

  it("generates a UUID when the header is an array", () => {
    expect(genReqId(requestWith(["a", "b"]))).toMatch(UUID);
  });

  it("generates a different UUID each time", () => {
    expect(genReqId(requestWith())).not.toBe(genReqId(requestWith()));
  });
});
