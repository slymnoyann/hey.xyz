import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(process.cwd(), "src");

const walk = (dir: string): string[] => {
  const files: string[] = [];

  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);

    if (statSync(path).isDirectory()) {
      files.push(...walk(path));
    } else if (path.endsWith(".tsx")) {
      files.push(path);
    }
  }

  return files;
};

/**
 * axe `image-redundant-alt`: an image alt that repeats the name, label or
 * title already rendered next to it makes a screen reader say it twice.
 * Media attachments keep their authored description (`*.alt`).
 */
const REDUNDANT_EXPRESSION =
  /(^|[.\s(!])(name|username|displayName|profileName|label|title|tierName|address)(\b|$)/;

/**
 * Two call sites keep a name in alt because the image is the only content:
 * mark them `alt-ok` on the same line.
 */

describe("image alt text", () => {
  it("never repeats the adjacent name, label or title", () => {
    const offenders: string[] = [];

    for (const file of walk(ROOT)) {
      const source = readFileSync(file, "utf8");
      const lines = source.split("\n");

      lines.forEach((line, index) => {
        for (const match of line.matchAll(/alt=\{([^}]*)\}/g)) {
          const expression = match[1];

          if (expression.includes(".alt") || line.includes("alt-ok")) {
            continue;
          }

          if (REDUNDANT_EXPRESSION.test(expression)) {
            offenders.push(
              `${relative(process.cwd(), file)}:${index + 1} alt={${expression}}`
            );
          }
        }
      });
    }

    expect(offenders).toEqual([]);
  });
});
