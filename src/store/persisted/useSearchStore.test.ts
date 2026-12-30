import { beforeEach, describe, expect, it } from "vitest";
import {
  migrateSearchRecents,
  searchStore
} from "@/store/persisted/useSearchStore";

const { addRecent, clearRecents, removeRecent } = searchStore.getState();
const values = () => searchStore.getState().recents.map(({ value }) => value);

describe("useSearchStore", () => {
  beforeEach(() => clearRecents());

  it("puts the newest search first and names each one once", () => {
    addRecent({ kind: "query", value: "crypto" });
    addRecent({ kind: "account", value: "0xAb" });
    addRecent({ kind: "query", value: " Crypto " });

    expect(searchStore.getState().recents).toEqual([
      { kind: "query", value: "Crypto" },
      { kind: "account", value: "0xAb" }
    ]);
  });

  it("keeps a profile and the same word apart", () => {
    addRecent({ kind: "query", value: "0xab" });
    addRecent({ kind: "account", value: "0xAB" });

    expect(values()).toEqual(["0xAB", "0xab"]);
  });

  it("holds six and leaves blanks out", () => {
    for (const value of ["a", "b", "c", "d", "e", "f", "g", "  "]) {
      addRecent({ kind: "query", value });
    }

    expect(values()).toEqual(["g", "f", "e", "d", "c", "b"]);
  });

  it("takes one away without touching the others", () => {
    addRecent({ kind: "query", value: "one" });
    addRecent({ kind: "query", value: "two" });
    removeRecent({ kind: "query", value: "ONE" });

    expect(values()).toEqual(["two"]);
  });

  it("carries over the profiles an older build kept", () => {
    expect(migrateSearchRecents({ accounts: ["0x1", 7, "0x2"] })).toEqual({
      recents: [
        { kind: "account", value: "0x1" },
        { kind: "account", value: "0x2" }
      ]
    });
    expect(migrateSearchRecents(undefined)).toEqual({ recents: [] });
  });
});
