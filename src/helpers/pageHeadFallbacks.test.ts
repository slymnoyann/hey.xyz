import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, test } from "vitest";

/**
 * The classic script in index.html that adds what browsers frozen on Windows 7
 * and older iPhones lack. It runs before every chunk, so a mistake in it stops
 * the whole app exactly where nobody here would see it.
 */
const page = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const script = page
  .slice(page.indexOf("<!-- Polyfills for browsers frozen"))
  .match(/<script>([\s\S]*?)<\/script>/)?.[1];

const runWithout = () => {
  const AbortSignal = {} as { any: typeof globalThis.AbortSignal.any };
  runInNewContext(script ?? "", { AbortController, AbortSignal });

  return AbortSignal;
};

describe("the page head's fallbacks", () => {
  test("AbortSignal.any stops with whichever signal comes first", () => {
    const { any } = runWithout();
    const reader = new AbortController();
    const timeout = new AbortController();
    const signal = any([reader.signal, timeout.signal]);

    expect(signal.aborted).toBe(false);
    timeout.abort("too slow");
    expect(signal.aborted).toBe(true);
    expect(signal.reason).toBe("too slow");
    reader.abort("left the page");
    expect(signal.reason).toBe("too slow");
  });

  test("and at once with one that had already stopped", () => {
    const signal = runWithout().any([
      new AbortController().signal,
      AbortSignal.abort("gone")
    ]);

    expect(signal.aborted).toBe(true);
    expect(signal.reason).toBe("gone");
  });

  test("leaves a browser that has it alone", () => {
    const own = AbortSignal.any;
    runInNewContext(script ?? "", { AbortController, AbortSignal });

    expect(AbortSignal.any).toBe(own);
  });
});
