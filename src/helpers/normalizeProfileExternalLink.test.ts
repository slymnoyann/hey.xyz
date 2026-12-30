import { describe, expect, it } from "vitest";
import { normalizeProfileExternalLink } from "./normalizeProfileExternalLink";

describe("normalizeProfileExternalLink", () => {
  it("normalizes X links with leading slashes and tracking params", () => {
    expect(
      normalizeProfileExternalLink(
        "x",
        "/ExampleUser?t=BvR5hWAx92xXlEw6CR7u2A&s=09"
      )
    ).toEqual({
      href: "https://x.com/ExampleUser",
      label: "@ExampleUser"
    });

    expect(
      normalizeProfileExternalLink("x", "https://x.com/ExampleUser?t=abc&s=09")
    ).toEqual({
      href: "https://x.com/ExampleUser",
      label: "@ExampleUser"
    });

    expect(
      normalizeProfileExternalLink("x", "https://twitter.com/@heyxyz/")
    ).toEqual({
      href: "https://x.com/heyxyz",
      label: "@heyxyz"
    });

    expect(normalizeProfileExternalLink("x", "@heyxyz")).toEqual({
      href: "https://x.com/heyxyz",
      label: "@heyxyz"
    });
  });

  it("normalizes website links and strips tracking query params", () => {
    expect(
      normalizeProfileExternalLink(
        "website",
        "https://www.hey.xyz/u/benjamin?utm_source=x&ref=1"
      )
    ).toEqual({
      href: "https://www.hey.xyz/u/benjamin",
      label: "hey.xyz/u/benjamin"
    });

    expect(normalizeProfileExternalLink("website", "hey.xyz")).toEqual({
      href: "https://hey.xyz/",
      label: "hey.xyz"
    });
  });

  it("returns null for empty inputs", () => {
    expect(normalizeProfileExternalLink("x", "   ")).toBeNull();
    expect(normalizeProfileExternalLink("x", "https://x.com/")).toBeNull();
    expect(normalizeProfileExternalLink("website", "")).toBeNull();
  });
});
