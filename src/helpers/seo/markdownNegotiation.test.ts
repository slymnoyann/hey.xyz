import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const phpTest = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../public/og/markdownNegotiation.test.php"
);

const phpAvailable = (): boolean => {
  try {
    execFileSync("php", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

describe.skipIf(!phpAvailable())("markdown content negotiation", () => {
  it("serves markdown from OG HTML when Accept prefers text/markdown", () => {
    const output = execFileSync("php", [phpTest], { encoding: "utf8" });
    expect(output.trim()).toBe("ok");
  });
});
