import { describe, expect, it } from "vitest";
import { isCutOff } from "./isCutOff";

describe("isCutOff", () => {
  it("knows a lost connection from an answer nobody likes", () => {
    expect(isCutOff(new TypeError("Failed to fetch"))).toBe(true);
    expect(isCutOff(new DOMException("too long", "TimeoutError"))).toBe(true);
    expect(isCutOff(new DOMException("left", "AbortError"))).toBe(false);
    expect(isCutOff(new Error("Quote: Please Try Again"))).toBe(false);
    expect(isCutOff(undefined)).toBe(false);
  });
});
