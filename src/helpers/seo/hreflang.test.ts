import { describe, expect, it } from "vitest";
import { buildHreflangAlternates } from "./hreflang";

describe("buildHreflangAlternates", () => {
  it("only emits x-default for same-URL locales", () => {
    const alternates = buildHreflangAlternates("/terms");

    expect(alternates).toHaveLength(1);
    expect(alternates[0]).toMatchObject({
      href: expect.stringContaining("/terms"),
      hreflang: "x-default"
    });
  });
});
