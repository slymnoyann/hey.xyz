import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Localstorage } from "@/data/storage";
import type { StockLoanPosition } from "@/helpers/stockLoan/position";
import {
  recallStockHolding,
  recallStockHoldings,
  recallStockLoan,
  recallStockLoanTerms,
  recallStockOutline,
  rememberStockHolding,
  rememberStockHoldings,
  rememberStockLoan,
  rememberStockLoanTerms
} from "@/helpers/stockWalletMemory";

const OWNER = "0xAbC0000000000000000000000000000000000001";
const DAY_MS = 24 * 60 * 60_000;

const inTimeZone = (timeZone: string) =>
  vi.stubGlobal("Intl", {
    DateTimeFormat: class {
      resolvedOptions = () => ({ timeZone });
    }
  });

const token = (id: string) => ({
  contractAddress: `0xB2${id}`,
  iconUrl: null,
  name: id,
  symbol: `${id}c`
});
const holding = (id: string, balance: bigint, decimals = 8) => ({
  balance,
  decimals,
  token: token(id)
});
const LOAN: StockLoanPosition = {
  collateral: {
    "0xb2aa": { amount: 1_000_500_000n, isCollateral: true, reserveId: 0 }
  },
  debt: 1_000_420_000n,
  ethWei: 10n ** 16n,
  health: 2.23,
  lent: 0n,
  riskPremium: 0,
  usdcBalance: 2_240_000_000n
};

const stubStorage = () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value)
  };
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("window", { localStorage: storage });

  return values;
};

describe("stockWalletMemory", () => {
  let values: Map<string, string>;

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-25T10:00:00Z") });
    values = stubStorage();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("knows nothing of a wallet it has not seen", () => {
    expect(recallStockHoldings(OWNER, [token("AA")])).toBeUndefined();
    expect(recallStockLoan(OWNER)).toBeUndefined();
    expect(recallStockOutline(OWNER)).toBeNull();
    expect(recallStockOutline(null)).toBeNull();
  });

  it("gives every token its balance back, to the last unit", () => {
    const units = 123_456_789_012_345_678_901n;
    rememberStockHoldings(OWNER, [
      holding("AA", units, 18),
      holding("BB", 0n),
      holding("CC", 5n)
    ]);

    expect(
      recallStockHoldings(OWNER.toLowerCase(), [
        token("CC"),
        token("BB"),
        token("AA"),
        token("DD")
      ])?.map(({ balance, decimals }) => [balance, decimals])
    ).toEqual([
      [5n, 8],
      [0n, 8],
      [units, 18],
      [0n, 8]
    ]);
  });

  it("tells an empty wallet from an unread one", () => {
    rememberStockHoldings(OWNER, [holding("AA", 0n)]);

    expect(recallStockOutline(OWNER)).toEqual({ count: 0, hasLoan: false });
  });

  it("keeps the loan beside the balances and counts shares put up for it", () => {
    rememberStockHoldings(OWNER, [holding("BB", 5n)]);
    rememberStockLoan(OWNER, LOAN);

    expect(recallStockLoan(OWNER)).toEqual(LOAN);
    expect(recallStockOutline(OWNER)).toEqual({ count: 2, hasLoan: true });

    rememberStockHoldings(OWNER, [holding("AA", 1n), holding("BB", 5n)]);

    // The same stock in the wallet and at Aave is one position.
    expect(recallStockOutline(OWNER)).toEqual({ count: 2, hasLoan: true });
  });

  it("knows one stock from its own page, never taking it for the wallet", () => {
    rememberStockHolding(OWNER, holding("AA", 7n));

    expect(recallStockHolding(OWNER, token("AA"))?.balance).toBe(7n);
    expect(recallStockHolding(OWNER, token("BB"))).toBeUndefined();
    expect(recallStockHoldings(OWNER, [token("AA")])).toBeUndefined();
    expect(recallStockOutline(OWNER)).toBeNull();
  });

  it("corrects one stock of a wallet it has read", () => {
    rememberStockHoldings(OWNER, [holding("AA", 1n), holding("BB", 5n)]);
    rememberStockHolding(OWNER, holding("AA", 7n));
    rememberStockHolding(OWNER, holding("BB", 0n));

    expect(
      recallStockHoldings(OWNER, [token("AA"), token("BB")])?.map(
        ({ balance }) => balance
      )
    ).toEqual([7n, 0n]);
    expect(recallStockOutline(OWNER)?.count).toBe(1);
    expect(recallStockHolding(OWNER, token("CC"))?.balance).toBe(0n);
  });

  it("never shows one wallet to another", () => {
    rememberStockHoldings(OWNER, [holding("AA", 1n)]);
    rememberStockLoan(OWNER, LOAN);
    const other = "0x0000000000000000000000000000000000000002";

    expect(recallStockOutline(other)).toBeNull();

    rememberStockHoldings(other, [holding("BB", 1n)]);

    expect(recallStockLoan(other)).toBeUndefined();
    expect(recallStockOutline(OWNER)).toBeNull();
  });

  it("forgets after a month", () => {
    rememberStockHoldings(OWNER, [holding("AA", 1n)]);

    vi.advanceTimersByTime(29 * DAY_MS);
    expect(recallStockOutline(OWNER)?.count).toBe(1);

    vi.advanceTimersByTime(2 * DAY_MS);
    expect(recallStockOutline(OWNER)).toBeNull();
  });

  it("ignores what it cannot read", () => {
    for (const raw of ["", "{", "null", "[]", '{"owner":1}']) {
      values.set(Localstorage.StockWallet, raw);
      expect(recallStockOutline(OWNER)).toBeNull();
    }

    values.set(
      Localstorage.StockWallet,
      JSON.stringify({
        held: {},
        isWhole: true,
        loan: { debt: "12" },
        owner: OWNER.toLowerCase(),
        savedAt: Date.now()
      })
    );
    expect(recallStockLoan(OWNER)).toBeUndefined();
  });

  it("goes on without storage", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
    vi.stubGlobal("window", { localStorage: { getItem: blocked } });

    expect(() =>
      rememberStockHoldings(OWNER, [holding("AA", 1n)])
    ).not.toThrow();
    expect(recallStockOutline(OWNER)).toBeNull();
    expect(recallStockLoanTerms()).toEqual({
      canBorrow: false,
      canLend: false,
      isKnown: false
    });
  });

  it("expects no loan offer on a first visit from the United States", () => {
    for (const [timeZone, isKnown] of [
      ["America/New_York", true],
      ["America/Indiana/Indianapolis", true],
      ["Pacific/Honolulu", true],
      ["America/Toronto", false],
      ["America/Sao_Paulo", false],
      ["Europe/Istanbul", false]
    ] as const) {
      inTimeZone(timeZone);
      expect(recallStockLoanTerms()).toEqual({
        canBorrow: false,
        canLend: false,
        isKnown
      });
    }
  });

  it("remembers what Aave offered, and tells that from never having asked", () => {
    inTimeZone("Europe/Istanbul");
    expect(recallStockLoanTerms()).toEqual({
      canBorrow: false,
      canLend: false,
      isKnown: false
    });

    rememberStockLoanTerms({
      isBorrowable: true,
      isLendable: false,
      isRegionAllowed: true
    });
    expect(recallStockLoanTerms()).toEqual({
      canBorrow: true,
      canLend: false,
      isKnown: true
    });

    rememberStockLoanTerms({
      isBorrowable: true,
      isLendable: true,
      isRegionAllowed: false
    });
    expect(recallStockLoanTerms()).toEqual({
      canBorrow: false,
      canLend: false,
      isKnown: true
    });
  });
});
