import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  dismissFirstSteps,
  markFirstStepDone,
  readFirstSteps,
  startFirstSteps,
  subscribeFirstSteps
} from "@/helpers/firstSteps";

const ADDRESS = "0xAbC0000000000000000000000000000000000001";

const store = new Map<string, string>();

vi.stubGlobal("localStorage", {
  clear: () => store.clear(),
  getItem: (key: string) => store.get(key) ?? null,
  removeItem: (key: string) => store.delete(key),
  setItem: (key: string, value: string) => store.set(key, value)
});

describe("firstSteps", () => {
  beforeEach(() => {
    store.clear();
  });

  it("is absent until signup starts it", () => {
    expect(readFirstSteps(ADDRESS)).toBeNull();
    startFirstSteps(ADDRESS);
    expect(readFirstSteps(ADDRESS.toLowerCase())).toEqual({ done: [] });
  });

  it("records each step once and forgets everything on dismiss", () => {
    startFirstSteps(ADDRESS);
    markFirstStepDone(ADDRESS, "follow");
    markFirstStepDone(ADDRESS, "follow");
    expect(readFirstSteps(ADDRESS)?.done).toEqual(["follow"]);

    dismissFirstSteps(ADDRESS);
    expect(readFirstSteps(ADDRESS)).toBeNull();
    expect(markFirstStepDone(ADDRESS, "profile")).toBeNull();
  });

  it("tells a mounted checklist about a finished step", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeFirstSteps(listener);
    startFirstSteps(ADDRESS);
    markFirstStepDone(ADDRESS, "follow");
    unsubscribe();
    markFirstStepDone(ADDRESS, "firstPost");
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
