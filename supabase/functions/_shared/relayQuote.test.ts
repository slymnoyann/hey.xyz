import { describe, expect, it } from "vitest";
import {
  isRelayKeyRefused,
  isRelayRefusal,
  readRelayFeeUsd,
  readRelaySteps,
  readRelayUsd
} from "./relayQuote";

const VAULT = "0x4Cd00E387622C35bDDB9b4c962C136462338BC31";
const step = (more: Record<string, unknown> = {}, data = {}) => ({
  action: "Confirm transaction in your wallet",
  data: { chainId: 8453, data: "0xabcd", to: VAULT, value: "0", ...data },
  description: "Depositing funds",
  id: "deposit",
  kind: "transaction",
  status: "incomplete",
  ...more
});
const cost = (usd: string | null) => ({
  amount: null,
  amountFormatted: null,
  usd
});

describe("readRelaySteps", () => {
  it("reads one transaction from each step, in the order given", () => {
    expect(
      readRelaySteps(
        [
          step({ id: "approve" }),
          // Some tokens want their approval set back to nothing first.
          step({ id: "approve" }, { data: "0x01" }),
          step({}, { value: "500" })
        ],
        8
      )
    ).toEqual([
      {
        chainId: 8453,
        data: "0xabcd",
        id: "approve",
        to: VAULT.toLowerCase(),
        value: "0"
      },
      expect.objectContaining({ data: "0x01", id: "approve" }),
      expect.objectContaining({ id: "deposit", value: "500" })
    ]);
  });

  it("leaves out what has been done already", () => {
    const steps = readRelaySteps(
      [step({ id: "approve", status: "complete" }), step()],
      8
    );

    expect(steps?.map(({ id }) => id)).toEqual(["deposit"]);
  });

  it("takes an amount written as a number, and none for nothing", () => {
    expect(readRelaySteps([step({}, { value: 7 })], 8)?.[0].value).toBe("7");
    expect(readRelaySteps([step({}, { value: undefined })], 8)?.[0].value).toBe(
      "0"
    );
  });

  it("gives up on a recipe it cannot read to the end", () => {
    const spoilt = [
      step({ kind: "signature" }),
      step({ data: undefined }),
      step({}, { to: "vault" }),
      step({}, { data: "deposit()" }),
      step({}, { chainId: "8453" }),
      step({}, { value: "0x1" }),
      step({}, { value: "-1" })
    ];

    for (const bad of spoilt) {
      expect(readRelaySteps([step({ id: "approve" }), bad], 8)).toBeNull();
    }
  });

  it("knows no recipe without a step, or with too many", () => {
    expect(readRelaySteps([], 8)).toBeNull();
    expect(readRelaySteps(undefined, 8)).toBeNull();
    expect(readRelaySteps([step({ status: "complete" })], 8)).toBeNull();
    expect(readRelaySteps([step(), step(), step()], 2)).toBeNull();
  });

  // Version 2 had its transactions one level further down.
  it("does not mistake an answer of the old version for one", () => {
    const { data, status, ...rest } = step();

    expect(
      readRelaySteps([{ ...rest, items: [{ data, status }] }], 8)
    ).toBeNull();
  });
});

describe("readRelayFeeUsd", () => {
  const fees = {
    app: cost("0"),
    execution: cost("-2.0126"),
    platform: cost("-0.0100"),
    sponsored: cost("0"),
    swap: cost("-0.3000")
  };

  it("adds up what Relay keeps, without the price of the trade", () => {
    expect(readRelayFeeUsd(fees, 0)).toBeCloseTo(2.0226, 6);
  });

  it("does not count coins that arrive as a fee", () => {
    expect(readRelayFeeUsd(fees, 2)).toBeCloseTo(0.0226, 6);
  });

  it("is never less than nothing", () => {
    expect(readRelayFeeUsd(fees, 5)).toBe(0);
    expect(
      readRelayFeeUsd(
        { ...fees, execution: cost("0.5"), platform: cost("0") },
        0
      )
    ).toBe(0);
  });

  it("does not take a missing price for a free transfer", () => {
    expect(readRelayFeeUsd({ ...fees, execution: cost(null) }, 0)).toBeNull();
    expect(readRelayFeeUsd({ gas: cost("-1") }, 0)).toBeNull();
    expect(readRelayFeeUsd(null, 0)).toBeNull();
  });
});

describe("readRelayUsd", () => {
  it("tells no price from a price of nothing", () => {
    expect(readRelayUsd("0")).toBe(0);
    expect(readRelayUsd("-0.02")).toBe(-0.02);
    expect(readRelayUsd(1.5)).toBe(1.5);

    for (const nothing of [null, undefined, "", " ", "n/a", Number.NaN, {}]) {
      expect(readRelayUsd(nothing)).toBeNull();
    }
  });
});

describe("what a status says", () => {
  it("keeps a bad key apart from a route that does not exist", () => {
    expect([400, 404].map(isRelayRefusal)).toEqual([true, true]);
    expect([401, 403].map(isRelayKeyRefused)).toEqual([true, true]);
    expect([200, 401, 403, 429, 500, 503].filter(isRelayRefusal)).toEqual([]);
    expect([200, 400, 404, 429, 500].filter(isRelayKeyRefused)).toEqual([]);
  });
});
