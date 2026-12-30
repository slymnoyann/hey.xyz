import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  REVIEW_WINDOW_MS,
  rememberRecordedPostViews,
  resetPostViewDedupeForTests,
  wasPostViewRecordedRecently
} from "./postViewDedupe";

const backing = new Map<string, string>();
vi.stubGlobal("sessionStorage", {
  getItem: (key: string) => backing.get(key) ?? null,
  removeItem: (key: string) => backing.delete(key),
  setItem: (key: string, value: string) => backing.set(key, value)
});

const NOW = 1_800_000_000_000;

describe("post view dedupe", () => {
  beforeEach(() => {
    backing.clear();
    resetPostViewDedupeForTests();
  });

  it("does not count the same viewer twice inside the window", () => {
    rememberRecordedPostViews("0xA", ["1"], NOW);

    expect(wasPostViewRecordedRecently("0xa", "1", NOW + 60_000)).toBe(true);
  });

  it("counts again after the window", () => {
    rememberRecordedPostViews("0xA", ["1"], NOW);

    expect(
      wasPostViewRecordedRecently("0xA", "1", NOW + REVIEW_WINDOW_MS + 1)
    ).toBe(false);
  });

  it("treats another account and a guest as new viewers", () => {
    rememberRecordedPostViews("0xA", ["1"], NOW);

    expect(wasPostViewRecordedRecently("0xB", "1", NOW)).toBe(false);
    expect(wasPostViewRecordedRecently(null, "1", NOW)).toBe(false);
  });

  it("survives a reload in the same tab", () => {
    rememberRecordedPostViews(null, ["7"], NOW);
    resetPostViewDedupeForTests();

    expect(wasPostViewRecordedRecently(undefined, "7", NOW)).toBe(true);
  });
});
