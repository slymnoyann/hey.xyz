import { describe, expect, it } from "vitest";
import {
  accountIsGone,
  accountIsLowEngagement,
  accountIsNew,
  createdAtDay,
  shouldNoindexAccount
} from "../script/seoIndexPolicy.mjs";

describe("seo index policy", () => {
  it("matches adult and gambling names the same way PHP does", () => {
    expect(accountIsGone({ username: { localName: "Best-Casino88" } })).toBe(
      true
    );
    expect(
      accountIsGone({
        metadata: { name: "OnlyFans daily" },
        username: { localName: "hey" }
      })
    ).toBe(true);
    expect(
      accountIsGone({
        metadata: { name: "Example Bank" },
        username: { localName: "examplebank" }
      })
    ).toBe(false);
  });

  it("noindexes new accounts and low engagement, and keeps a stats miss", () => {
    const recent = new Date(Date.now() - 2 * 86_400_000).toISOString();
    const old = new Date(Date.now() - 400 * 86_400_000).toISOString();

    expect(accountIsNew(recent)).toBe(true);
    expect(accountIsNew(old)).toBe(false);
    expect(accountIsNew(null)).toBe(false);
    expect(accountIsLowEngagement({ feedActions: 1, followers: 1 })).toBe(true);
    expect(accountIsLowEngagement({ feedActions: 1, followers: 20 })).toBe(
      false
    );
    expect(accountIsLowEngagement(null)).toBe(false);
    expect(
      shouldNoindexAccount(recent, { feedActions: 100, followers: 100 })
    ).toBe(true);
    expect(
      shouldNoindexAccount(old, { feedActions: 100, followers: 100 })
    ).toBe(false);
    expect(createdAtDay(old)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
