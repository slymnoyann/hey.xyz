import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const bootstrap = readFileSync(
  join(process.cwd(), "public/og/bootstrap.php"),
  "utf8"
);

const claimBlock = (() => {
  const start = bootstrap.indexOf("function heyOgClaimHtmlRender(");

  if (start === -1) {
    throw new Error("heyOgClaimHtmlRender not found");
  }

  const end = bootstrap.indexOf("\nfunction ", start + 1);

  return bootstrap.slice(start, end === -1 ? undefined : end);
})();

describe("crawler lock contention", () => {
  it("renders without the lock instead of answering 503", () => {
    // The held branch must fall through for crawlers. Sending the degraded
    // plan on lock contention is what made Googlebot read "503 Retry-After".
    expect(claimBlock).toContain("if ($waits) {");
    expect(claimBlock).toContain("rendering without it");
    expect(claimBlock).toMatch(
      /if \(\$waits\) \{\s*error_log\([^)]*\);\s*\} else \{\s*heyOgServeStaleOrDegraded\(/s
    );
  });

  it("still degrades browsers that lose the lock with nothing cached", () => {
    expect(claimBlock).toContain("'render lock unavailable'");
  });

  it("gives crawlers a longer wait than browsers", () => {
    expect(claimBlock).toContain("HEY_OG_CRAWLER_LOCK_WAIT_SECONDS");
    expect(claimBlock).toContain("HEY_OG_LOCK_MISS_WAIT_SECONDS");
  });
});
