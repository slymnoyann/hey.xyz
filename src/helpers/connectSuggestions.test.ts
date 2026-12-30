import { describe, expect, it } from "vitest";
import { PremiumTier } from "@/data/premium";
import {
  prependConnectPinnedAccounts,
  resolveConnectSuggestions
} from "@/helpers/connectSuggestions";
import { CONNECT_PINNED_USERNAMES } from "@/helpers/fetchConnectPinnedAccounts";
import type { ConnectPremiumMember } from "@/helpers/fetchConnectPremiumAccounts";
import type { AccountFragment } from "@/indexer/generated";

const makeAccount = (
  address: string,
  operations: Partial<AccountFragment["operations"]> = {}
): AccountFragment =>
  ({
    address,
    metadata: { name: address },
    operations,
    owner: address,
    username: { localName: address }
  }) as unknown as AccountFragment;

const makeMember = (
  address: string,
  tier: ConnectPremiumMember["tier"],
  followerCount = 0
): ConnectPremiumMember => ({
  account: makeAccount(address),
  followerCount,
  tier
});

/** An account whose follow needs a payment (Super Follow). */
const makePaidFollowAccount = (address: string): AccountFragment =>
  ({
    ...makeAccount(address),
    rules: {
      anyOf: [],
      required: [
        {
          config: [
            {
              __typename: "BigDecimalKeyValue",
              bigDecimal: "5",
              key: "amount"
            },
            {
              __typename: "AddressKeyValue",
              address: "0xusdc",
              key: "assetContract"
            }
          ],
          type: "SIMPLE_PAYMENT"
        }
      ]
    }
  }) as unknown as AccountFragment;

const addresses = (accounts: AccountFragment[]): string[] =>
  accounts.map((account) => account.address);

const HEY = makeAccount("0xhey");
const HEY_NEWS = makeAccount("0xheynews");
const NAMY = makeAccount("0xnamy");

describe("CONNECT_PINNED_USERNAMES", () => {
  it("pins the app's own profiles in the promised order", () => {
    expect([...CONNECT_PINNED_USERNAMES]).toEqual([
      "hey",
      "heynews",
      "namyleusa"
    ]);
  });
});

describe("resolveConnectSuggestions", () => {
  it("puts the pinned profiles first, in their declared order", () => {
    const members = [
      makeMember("0xenterprise", PremiumTier.ENTERPRISE),
      makeMember("0xbasic", PremiumTier.BASIC)
    ];

    expect(
      addresses(
        resolveConnectSuggestions(
          members,
          [HEY, HEY_NEWS, NAMY],
          "0xviewer",
          new Map()
        )
      )
    ).toEqual(["0xhey", "0xheynews", "0xnamy", "0xenterprise", "0xbasic"]);
  });

  it("ranks each tier by follower count, highest first", () => {
    const members = [
      makeMember("0xultraLow", PremiumTier.ENTERPRISE, 4),
      makeMember("0xproLow", PremiumTier.PRO, 2),
      makeMember("0xultraHigh", PremiumTier.ENTERPRISE, 40),
      makeMember("0xbasicHigh", PremiumTier.BASIC, 9),
      makeMember("0xproHigh", PremiumTier.PRO, 20),
      makeMember("0xbasicLow", PremiumTier.BASIC, 1)
    ];

    expect(
      addresses(
        resolveConnectSuggestions(
          members,
          [HEY, HEY_NEWS, NAMY],
          "0xviewer",
          new Map()
        )
      )
    ).toEqual([
      "0xhey",
      "0xheynews",
      "0xnamy",
      "0xultraHigh",
      "0xultraLow",
      "0xproHigh",
      "0xproLow",
      "0xbasicHigh",
      "0xbasicLow"
    ]);
  });

  it("keeps arrival order when follower counts tie", () => {
    const members = [
      makeMember("0xultraFirst", PremiumTier.ENTERPRISE, 5),
      makeMember("0xultraSecond", PremiumTier.ENTERPRISE, 5),
      makeMember("0xproFirst", PremiumTier.PRO, 3),
      makeMember("0xproSecond", PremiumTier.PRO, 3)
    ];

    expect(
      addresses(resolveConnectSuggestions(members, [], "0xviewer", new Map()))
    ).toEqual(["0xultraFirst", "0xultraSecond", "0xproFirst", "0xproSecond"]);
  });

  it("keeps today's order after the pinned block", () => {
    const members = [
      makeMember("0xbasicA", PremiumTier.BASIC),
      makeMember("0xenterprise", PremiumTier.ENTERPRISE),
      makeMember("0xbasicB", PremiumTier.BASIC)
    ];

    expect(
      addresses(resolveConnectSuggestions(members, [], "0xviewer", new Map()))
    ).toEqual(["0xenterprise", "0xbasicA", "0xbasicB"]);
  });

  it("drops a pinned profile the reader already follows", () => {
    // Following one must not leave an empty slot: the next profile moves up.
    const followStatus = new Map([["0xhey", true]]);

    expect(
      addresses(
        resolveConnectSuggestions(
          [],
          [HEY, HEY_NEWS, NAMY],
          "0xviewer",
          followStatus
        )
      )
    ).toEqual(["0xheynews", "0xnamy"]);
  });

  it("drops a pinned profile the reader blocked", () => {
    const blocked = makeAccount("0xhey", { isBlockedByMe: true });

    expect(
      addresses(
        resolveConnectSuggestions(
          [],
          [blocked, HEY_NEWS],
          "0xviewer",
          new Map()
        )
      )
    ).toEqual(["0xheynews"]);
  });

  it("never suggests the reader their own profile as a pinned row", () => {
    expect(
      addresses(
        resolveConnectSuggestions([], [HEY, HEY_NEWS], "0xhey", new Map())
      )
    ).toEqual(["0xheynews"]);
  });

  it("lists a pinned profile that is also a member only once, in the pinned slot", () => {
    const members = [
      makeMember("0xenterprise", PremiumTier.ENTERPRISE),
      makeMember("0xhey", PremiumTier.ENTERPRISE)
    ];

    expect(
      addresses(
        resolveConnectSuggestions(members, [HEY], "0xviewer", new Map())
      )
    ).toEqual(["0xhey", "0xenterprise"]);
  });

  it("follows the bulk follow map over a stale account flag", () => {
    // A profile followed in this session still carries `isFollowedByMe: false`
    // in the account fetched a moment earlier; the bulk answer is the truth.
    const stale = makeAccount("0xhey", { isFollowedByMe: false });

    expect(
      addresses(
        resolveConnectSuggestions(
          [],
          [stale],
          "0xviewer",
          new Map([["0xhey", true]])
        )
      )
    ).toEqual([]);
  });
});

describe("Super Follow accounts", () => {
  it("leaves paid-follow members out of the suggestions", () => {
    const members = [
      makeMember("0xfree", PremiumTier.PRO),
      {
        ...makeMember("0xpaid", PremiumTier.ENTERPRISE, 999),
        account: makePaidFollowAccount("0xpaid")
      }
    ];

    expect(
      addresses(resolveConnectSuggestions(members, [], undefined, new Map()))
    ).toEqual(["0xfree"]);
  });

  it("leaves a paid-follow pinned profile out too", () => {
    expect(
      addresses(
        prependConnectPinnedAccounts(
          [NAMY],
          [makePaidFollowAccount("0xpaidpin"), HEY],
          undefined,
          new Map()
        )
      )
    ).toEqual(["0xhey", "0xnamy"]);
  });
});

describe("prependConnectPinnedAccounts", () => {
  it("puts the pinned profiles in front of a flat list", () => {
    expect(
      addresses(
        prependConnectPinnedAccounts(
          [makeAccount("0xultraA"), makeAccount("0xultraB")],
          [HEY, HEY_NEWS, NAMY],
          "0xviewer",
          new Map()
        )
      )
    ).toEqual(["0xhey", "0xheynews", "0xnamy", "0xultraA", "0xultraB"]);
  });

  it("keeps the incoming order for everything after the pinned block", () => {
    expect(
      addresses(
        prependConnectPinnedAccounts(
          [makeAccount("0xb"), makeAccount("0xa")],
          [],
          "0xviewer",
          new Map()
        )
      )
    ).toEqual(["0xb", "0xa"]);
  });

  it("lists a profile that is pinned and suggested only once", () => {
    expect(
      addresses(
        prependConnectPinnedAccounts(
          [HEY, makeAccount("0xultra")],
          [HEY],
          "0xviewer",
          new Map()
        )
      )
    ).toEqual(["0xhey", "0xultra"]);
  });

  it("drops pinned profiles the reader already follows", () => {
    expect(
      addresses(
        prependConnectPinnedAccounts(
          [makeAccount("0xultra")],
          [HEY, HEY_NEWS, NAMY],
          "0xviewer",
          new Map([["0xhey", true]])
        )
      )
    ).toEqual(["0xheynews", "0xnamy", "0xultra"]);
  });

  it("never suggests the reader their own profile", () => {
    expect(
      addresses(
        prependConnectPinnedAccounts([], [HEY, HEY_NEWS], "0xhey", new Map())
      )
    ).toEqual(["0xheynews"]);
  });
});
