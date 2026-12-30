import { describe, expect, it } from "vitest";
import { PremiumTier, type PremiumTierValue } from "@/data/premium";
import {
  AccountMatch,
  accountMatchOf,
  filterRealAccountMatches,
  rankAccountResults,
  rankAccountSearch
} from "./rankAccountSearch";

const account = (localName: string, name?: string, address = localName) => ({
  address,
  metadata: name ? { name } : null,
  username: { localName }
});

const handles = (items: { username: { localName: string } }[]) =>
  items.map((item) => item.username.localName);

const noTier = () => PremiumTier.NONE;
const tiersOf =
  (tiers: Record<string, PremiumTierValue>) => (address: string) =>
    tiers[address] ?? PremiumTier.NONE;

describe("accountMatchOf", () => {
  it("treats a handle or a word of the name starting with the text as strong", () => {
    expect(accountMatchOf({ handle: "joshgordon", name: null }, "josh")).toBe(
      AccountMatch.Strong
    );
    expect(
      accountMatchOf({ handle: "jstark", name: "Josh Stark" }, "stark")
    ).toBe(AccountMatch.Strong);
    expect(accountMatchOf({ handle: "riddler", name: "Ali" }, "ali")).toBe(
      AccountMatch.Strong
    );
  });

  it("folds accents and the Turkish dotless i", () => {
    expect(accountMatchOf({ handle: "x", name: "Işıl Çelik" }, "isil")).toBe(
      AccountMatch.Strong
    );
  });

  it("marks Lens' typo-tolerant hits as loose", () => {
    expect(accountMatchOf({ handle: "merert", name: null }, "mert")).toBe(
      AccountMatch.Loose
    );
  });
});

describe("rankAccountResults", () => {
  it("puts a handle typed in full first, also with spaces or @", () => {
    const ranked = rankAccountResults(
      [account("kurdistani"), account("stanikulechov"), account("stani")],
      { query: "Stani Kulechov", tierOf: noTier }
    );

    expect(handles(ranked)[0]).toBe("stanikulechov");
    expect(
      handles(
        rankAccountResults([account("stanis"), account("stani")], {
          query: "@stani",
          tierOf: noTier
        })
      )[0]
    ).toBe("stani");
  });

  it("puts a full handle above a full display name", () => {
    const ranked = rankAccountResults(
      [account("joshcrnls", "josh"), account("josh")],
      { query: "josh", tierOf: noTier }
    );

    expect(handles(ranked)).toEqual(["josh", "joshcrnls"]);
  });

  it("ranks real people above empty look-alikes by popularity", () => {
    const popularity: Record<string, number> = { joshfraser: 1, joshgordon: 2 };
    const ranked = rankAccountResults(
      [
        account("josh_"),
        account("joshe"),
        account("josefj"),
        account("joshgordon"),
        account("joshfraser")
      ],
      {
        popularityOf: (address) => popularity[address] ?? 0,
        query: "josh",
        tierOf: noTier
      }
    );

    expect(handles(ranked)).toEqual([
      "joshgordon",
      "joshfraser",
      "josh_",
      "joshe",
      "josefj"
    ]);
  });

  it("sinks typo-tolerant hits however popular they are", () => {
    const ranked = rankAccountResults(
      [account("merich"), account("merert"), account("mertcan")],
      {
        popularityOf: (address) => (address === "merich" ? 100 : 0),
        query: "mert",
        tierOf: noTier
      }
    );

    expect(handles(ranked)[0]).toBe("mertcan");
  });

  it("lifts premium members that match by tier, but not loose hits", () => {
    const ranked = rankAccountResults(
      [
        account("alice"),
        account("albasic"),
        account("alultra"),
        account("alpro"),
        account("bob")
      ],
      {
        query: "al",
        tierOf: tiersOf({
          albasic: PremiumTier.BASIC,
          alpro: PremiumTier.PRO,
          alultra: PremiumTier.ENTERPRISE,
          bob: PremiumTier.ENTERPRISE
        })
      }
    );

    expect(handles(ranked)).toEqual([
      "alultra",
      "alpro",
      "albasic",
      "alice",
      "bob"
    ]);
  });

  it("does not lift a premium member for one or two letters inside a name", () => {
    const ranked = rankAccountResults([account("kalo"), account("alan")], {
      query: "al",
      tierOf: tiersOf({ kalo: PremiumTier.ENTERPRISE })
    });

    expect(handles(ranked)).toEqual(["alan", "kalo"]);
  });

  it("keeps the first copy of an account", () => {
    const ranked = rankAccountResults(
      [account("ann", "First", "0x1"), account("ann", "Second", "0X1")],
      { query: "ann", tierOf: noTier }
    );

    expect(ranked).toHaveLength(1);
    expect(ranked[0].metadata?.name).toBe("First");
  });
});

describe("rankAccountSearch", () => {
  it("prefers people the reader knows over strangers with more followers", () => {
    const ranked = rankAccountSearch(
      [
        { address: "a", followers: 900, handle: "anna", source: 3 },
        { address: "b", followers: 5, handle: "annie", source: 1 }
      ],
      {
        addressOf: (item) => item.address,
        affinityOf: (item) => item.source,
        fieldsOf: (item) => ({ handle: item.handle, name: null }),
        popularityOf: (item) => item.followers,
        query: "ann",
        tierOf: noTier
      }
    );

    expect(ranked.map(({ item }) => item.handle)).toEqual(["annie", "anna"]);
  });
});

describe("filterRealAccountMatches", () => {
  it("keeps display-name matches and drops look-alikes", () => {
    expect(
      handles(
        filterRealAccountMatches(
          [account("riddler", "Ali"), account("silo8"), account("aliaa")],
          "ali"
        )
      )
    ).toEqual(["riddler", "aliaa"]);
  });

  it("adds nothing for an empty query", () => {
    expect(filterRealAccountMatches([account("ann")], " @ ")).toEqual([]);
  });
});
