import { describe, expect, it } from "vitest";
import { isSameOrigin } from "@/helpers/isSameOrigin";

describe("isSameOrigin", () => {
  const reference = "https://hey.xyz";

  it("matches exact same origin with normalized default port", () => {
    expect(isSameOrigin("https://hey.xyz/posts/123", reference)).toBe(true);
    expect(isSameOrigin("https://hey.xyz:443/stock", reference)).toBe(true);
    expect(isSameOrigin(new URL("https://hey.xyz/u/stani"), reference)).toBe(
      true
    );
  });

  it("rejects prefix spoofing, different subdomains, and scheme downgrades", () => {
    expect(
      isSameOrigin("https://hey.xyz.attacker.example/posts/123", reference)
    ).toBe(false);
    expect(isSameOrigin("https://blog.hey.xyz/posts/123", reference)).toBe(
      false
    );
    expect(isSameOrigin("http://hey.xyz/posts/123", reference)).toBe(false);
  });

  it("rejects opaque null origins and invalid URLs", () => {
    expect(isSameOrigin("null", "null")).toBe(false);
    expect(isSameOrigin("data:text/html,hi", "data:text/html,bye")).toBe(false);
    expect(isSameOrigin("not-a-url", reference)).toBe(false);
  });

  it("validates MessageEvent origins safely", () => {
    const trustedEvent = new MessageEvent("message", {
      origin: "https://hey.xyz"
    });
    const untrustedEvent = new MessageEvent("message", {
      origin: "https://evil.example"
    });
    const opaqueEvent = new MessageEvent("message", { origin: "null" });

    expect(isSameOrigin(trustedEvent, reference)).toBe(true);
    expect(isSameOrigin(untrustedEvent, reference)).toBe(false);
    expect(isSameOrigin(opaqueEvent, "null")).toBe(false);
  });
});
