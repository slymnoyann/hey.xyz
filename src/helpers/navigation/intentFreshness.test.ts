import { beforeEach, describe, expect, it } from "vitest";
import {
  accountIntentKey,
  forgetIntent,
  getIntentFreshness,
  isIntentFresh,
  markIntentFresh,
  postIntentKey,
  resetIntentFreshness
} from "./intentFreshness";

describe("intentFreshness", () => {
  beforeEach(() => {
    resetIntentFreshness();
  });

  it("treats an unseen key as unknown", () => {
    expect(getIntentFreshness(postIntentKey("abc"))).toBe("unknown");
    expect(isIntentFresh(postIntentKey("abc"))).toBe(false);
  });

  it("keeps a prefetch fresh inside the window and stale after it", () => {
    const key = postIntentKey("abc");
    markIntentFresh(key, 5000);
    expect(getIntentFreshness(key)).toBe("fresh");

    // ttl 0 puts the deadline at "now", which has already passed on read.
    markIntentFresh(key, 0);
    expect(getIntentFreshness(key)).toBe("stale");
    expect(isIntentFresh(key)).toBe(false);
  });

  it("forgets a key explicitly", () => {
    const key = postIntentKey("abc");
    markIntentFresh(key);
    forgetIntent(key);
    expect(getIntentFreshness(key)).toBe("unknown");
  });

  it("keys posts by slug, not by row", () => {
    const key = postIntentKey("2f36xexample0000003");
    markIntentFresh(key);
    expect(isIntentFresh(postIntentKey("2f36xexample0000003"))).toBe(true);
    expect(isIntentFresh(accountIntentKey("0xabc"))).toBe(false);
  });

  it("prefers the username key over the address key", () => {
    expect(accountIntentKey("0xABC", "Grace")).toBe("account:u:grace");
    expect(accountIntentKey("0xABC")).toBe("account:a:0xabc");
    expect(accountIntentKey(null, null)).toBeNull();
  });

  it("treats a null key as unknown", () => {
    expect(getIntentFreshness(null)).toBe("unknown");
  });
});
