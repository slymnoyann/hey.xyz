import { describe, expect, it } from "vitest";
import {
  cssDurationMs,
  motionMs,
  motionWaitMs,
  parseCssDurationMs
} from "@/helpers/motion";

/**
 * The fallbacks are the contract: `motionMs` is called from render and from
 * timers, and during prerender there is no document to measure. If these drift
 * from `src/styles.css` @theme, an overlay unmounts before its transition ends.
 */
describe("motionMs", () => {
  it("returns the ladder fallbacks when there is no document", () => {
    expect(motionMs("instant")).toBe(75);
    expect(motionMs("quick")).toBe(150);
    expect(motionMs("base")).toBe(200);
    expect(motionMs("slow")).toBe(300);
  });

  it("never returns zero", () => {
    for (const step of ["instant", "quick", "base", "slow"] as const) {
      expect(motionMs(step)).toBeGreaterThan(0);
    }
  });
});

describe("parseCssDurationMs", () => {
  it("reads milliseconds as written in the source", () => {
    expect(parseCssDurationMs(" 300ms")).toBe(300);
    expect(parseCssDurationMs("75MS")).toBe(75);
  });

  it("reads the seconds the build turns them into", () => {
    expect(parseCssDurationMs(".3s")).toBe(300);
    expect(parseCssDurationMs(".15s")).toBeCloseTo(150);
    expect(parseCssDurationMs("2s")).toBe(2000);
  });

  it("knows a value without a time unit is not a time", () => {
    expect(parseCssDurationMs("")).toBeNull();
    expect(parseCssDurationMs("300")).toBeNull();
    expect(parseCssDurationMs("4px")).toBeNull();
  });
});

describe("motionWaitMs", () => {
  it("adds the margin so the timer outlives the transition", () => {
    expect(motionWaitMs("slow", 100)).toBe(400);
    expect(motionWaitMs("base")).toBe(250);
  });
});

describe("cssDurationMs", () => {
  it("falls back when the property cannot be measured", () => {
    expect(cssDurationMs("--shake-dur-a", 80)).toBe(80);
  });
});
