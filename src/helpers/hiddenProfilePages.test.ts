import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import hiddenProfilePages from "@/data/hiddenProfilePages.json";
import { isHiddenProfileHandle } from "@/helpers/hiddenProfilePages";

const PHP_SOURCE = readFileSync(
  new URL("../../public/og/hiddenProfilePages.inc.php", import.meta.url),
  "utf8"
);

const PHP_LIST = /HEY_HIDDEN_PROFILE_HANDLES\s*=\s*\[([^\]]*)\]/;
const QUOTED_HANDLE = /'([^']*)'|"([^"]*)"/g;

const readPhpHandles = (): string[] => {
  const [, list] = PHP_LIST.exec(PHP_SOURCE) ?? [];

  if (!list) {
    return [];
  }

  return [...list.matchAll(QUOTED_HANDLE)].map((match) => match[1] ?? match[2]);
};

const normalize = (values: string[]): string[] =>
  values.map((value) => value.toLowerCase()).sort();

describe("hidden profile pages", () => {
  it("keeps the PHP mirror identical to the JSON list", () => {
    // The client reads the JSON, the site reads the PHP include. A handle added
    // to one and not the other either 404s a page the app still renders, or
    // renders a page the site already answers with a 404 card.
    expect(normalize(readPhpHandles())).toEqual(
      normalize(hiddenProfilePages.hiddenProfileHandles)
    );
  });

  it("matches a handle regardless of case or a leading @", () => {
    for (const handle of hiddenProfilePages.hiddenProfileHandles) {
      expect(isHiddenProfileHandle(handle)).toBe(true);
      expect(isHiddenProfileHandle(handle.toUpperCase())).toBe(true);
      expect(isHiddenProfileHandle(`@${handle}`)).toBe(true);
    }
  });

  it("does not hide a profile that is not on the list", () => {
    expect(isHiddenProfileHandle("hey")).toBe(false);
    expect(isHiddenProfileHandle("example-hidden-profiles")).toBe(false);
    expect(
      isHiddenProfileHandle("0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA")
    ).toBe(false);
    expect(isHiddenProfileHandle("")).toBe(false);
    expect(isHiddenProfileHandle(null)).toBe(false);
    expect(isHiddenProfileHandle(undefined)).toBe(false);
  });
});
