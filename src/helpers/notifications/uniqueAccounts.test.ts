import { describe, expect, it } from "vitest";
import { uniqueAccounts } from "@/helpers/notifications/uniqueAccounts";

describe("uniqueAccounts", () => {
  it("names each person once, whatever the address is written like", () => {
    expect(
      uniqueAccounts([
        { address: "0xAb", name: "Ada" },
        { address: "0xcd", name: "Bo" },
        { address: "0xaB", name: "Ada again" }
      ]).map(({ name }) => name)
    ).toEqual(["Ada", "Bo"]);
  });

  it("skips what is nobody", () => {
    expect(uniqueAccounts([null, undefined, { address: "" }])).toEqual([]);
  });
});
