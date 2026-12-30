import { describe, expect, it } from "vitest";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";

describe("sanitizeHttpUrl", () => {
  it("allows http and https urls", () => {
    expect(sanitizeHttpUrl("https://hey.xyz/posts/abc")).toBe(
      "https://hey.xyz/posts/abc"
    );
    expect(sanitizeHttpUrl("http://example.com")).toBe("http://example.com");
  });

  it("prefixes bare hosts with https", () => {
    expect(sanitizeHttpUrl("example.com/path")).toBe(
      "https://example.com/path"
    );
  });

  it("rejects javascript data and blob urls", () => {
    expect(sanitizeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeHttpUrl("javascript://alert(1)")).toBeNull();
    expect(sanitizeHttpUrl("data:text/html,hi")).toBeNull();
    expect(sanitizeHttpUrl("blob:https://hey.xyz/1")).toBeNull();
  });

  it("rejects empty and invalid values", () => {
    expect(sanitizeHttpUrl("")).toBeNull();
    expect(sanitizeHttpUrl("https://")).toBeNull();
  });
});
