import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import goneProfiles from "@/data/seoGoneProfiles.json";
import indexPolicy from "@/data/seoIndexPolicy.json";
import {
  shouldNoindexAccount,
  usernameLooksAutomated
} from "../../script/seoIndexPolicy.mjs";

const readDeployed = (filename: string): unknown =>
  JSON.parse(
    readFileSync(
      new URL(`../../public/og/${filename}`, import.meta.url),
      "utf8"
    )
  );

describe("seo index policy", () => {
  it("ships the same gone-profile terms to PHP", () => {
    expect(readDeployed("seoGoneProfiles.json")).toEqual(goneProfiles);
  });

  it("ships the same index thresholds to PHP", () => {
    expect(readDeployed("seoIndexPolicy.json")).toEqual(indexPolicy);
  });

  it("keeps the quality bar explicit", () => {
    expect(indexPolicy.minAccountAgeDays).toBe(30);
    expect(indexPolicy.minFollowers).toBe(5);
    expect(indexPolicy.minFeedActions).toBe(3);
    expect(indexPolicy.autoUsernameMaxFollowers).toBe(50);
    expect(goneProfiles.terms).toContain("casino");
    expect(goneProfiles.terms).toContain("porn");
  });
});

const OLD = "2022-01-01T00:00:00Z";
const active = {
  bio: "",
  feedActions: 128,
  followers: 280,
  localName: "andy",
  originalPosts: 100
};

describe("profile index rule", () => {
  it("keeps an active account even without a bio", () => {
    expect(shouldNoindexAccount(OLD, active)).toBe(false);
  });

  it("drops an account with no post or bio of its own", () => {
    expect(shouldNoindexAccount(OLD, { ...active, originalPosts: 0 })).toBe(
      true
    );
    expect(
      shouldNoindexAccount(OLD, { ...active, bio: "Builder", originalPosts: 0 })
    ).toBe(false);
  });

  it("drops bulk-made handles few people follow", () => {
    expect(usernameLooksAutomated("0o124")).toBe(true);
    expect(usernameLooksAutomated("31110")).toBe(true);
    expect(usernameLooksAutomated("norwin")).toBe(false);
    expect(
      shouldNoindexAccount(OLD, { ...active, followers: 3, localName: "0o124" })
    ).toBe(true);
    expect(shouldNoindexAccount(OLD, { ...active, localName: "80362" })).toBe(
      false
    );
  });

  it("never drops on unknown stats", () => {
    expect(shouldNoindexAccount(OLD, null)).toBe(false);
  });
});
