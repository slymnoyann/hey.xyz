import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import blockedPostApps from "@/data/blockedPostApps.json";
import { HEY_APP } from "@/data/constants";
import {
  isBlockedPostApp,
  isPostFromBlockedApp
} from "@/helpers/blockedPostApps";

const PHP_SOURCE = readFileSync(
  new URL("../../public/og/blockedPostApps.inc.php", import.meta.url),
  "utf8"
);

const PHP_LIST = /HEY_BLOCKED_POST_APPS\s*=\s*\[([^\]]*)\]/;
const QUOTED = /'([^']*)'|"([^"]*)"/g;

const readPhpAddresses = (): string[] => {
  const [, list] = PHP_LIST.exec(PHP_SOURCE) ?? [];

  if (!list) {
    return [];
  }

  return [...list.matchAll(QUOTED)].map((match) => match[1] ?? match[2]);
};

const normalize = (values: string[]): string[] =>
  values.map((value) => value.toLowerCase()).sort();

const GALLERY_PUBLISHER = "0x840F9759D25cA59b025d95E43ED0AAfcCB1137C7";

describe("blocked post apps", () => {
  it("keeps the PHP mirror identical to the JSON list", () => {
    expect(normalize(readPhpAddresses())).toEqual(
      normalize(blockedPostApps.blockedPostApps.map((app) => app.address))
    );
  });

  it("blocks Gallery Publisher regardless of case", () => {
    expect(isBlockedPostApp(GALLERY_PUBLISHER)).toBe(true);
    expect(isBlockedPostApp(GALLERY_PUBLISHER.toLowerCase())).toBe(true);
  });

  it("never blocks Hey itself or a post without an app", () => {
    expect(isBlockedPostApp(HEY_APP)).toBe(false);
    expect(isBlockedPostApp("")).toBe(false);
    expect(isBlockedPostApp(null)).toBe(false);
    expect(isPostFromBlockedApp({ app: null }, undefined)).toBe(false);
  });

  it("blocks a repost whose target came from a blocked app", () => {
    expect(
      isPostFromBlockedApp(
        { app: { address: HEY_APP } },
        { app: { address: GALLERY_PUBLISHER } }
      )
    ).toBe(true);
  });
});
