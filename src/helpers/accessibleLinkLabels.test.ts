import { describe, expect, it } from "vitest";
import {
  buildBreadcrumbLinkLabel,
  buildPostTimestampLinkLabel
} from "@/helpers/accessibleLinkLabels";

describe("breadcrumb link labels", () => {
  it("names the trail root as site plus home", () => {
    expect(buildBreadcrumbLinkLabel(0, "Hey", "Home")).toBe("Hey — Home");
    expect(buildBreadcrumbLinkLabel(0, "Hey", "Anasayfa")).toBe(
      "Hey — Anasayfa"
    );
  });

  it("keeps deeper crumbs as their own name", () => {
    expect(buildBreadcrumbLinkLabel(1, "Hey", "Home")).toBe("Hey");
    expect(buildBreadcrumbLinkLabel(1, "Crypto", "Home")).toBe("Crypto");
  });

  it("falls back to the plain name without a home label", () => {
    expect(buildBreadcrumbLinkLabel(0, "Hey", "")).toBe("Hey");
  });
});

describe("post timestamp link labels", () => {
  it("adds the author to the absolute time", () => {
    expect(buildPostTimestampLinkLabel("3 Nov 2026 14:32", "hey")).toBe(
      "3 Nov 2026 14:32 · @hey"
    );
  });

  it("keeps two same-day posts by different authors distinct", () => {
    const first = buildPostTimestampLinkLabel("3 Nov 2026", "ada");
    const second = buildPostTimestampLinkLabel("3 Nov 2026", "charlie");

    expect(first).not.toBe(second);
  });

  it("does not leave a dangling separator without a handle", () => {
    expect(buildPostTimestampLinkLabel("3 Nov 2026", "  ")).toBe("3 Nov 2026");
  });
});
