import { describe, expect, it } from "vitest";
import {
  chainsFromGasZipPayload,
  type GasZipQuoteRequest,
  normalizeGasZipExpiresAt,
  quoteFromGasZipPayload,
  refuelFromGasZipPayload,
  statusFromGasZipPayload
} from "@/helpers/gaszip/api";
import { GASZIP_QUOTE_MAX_AGE_MS } from "@/helpers/gaszip/types";

const REQUEST: GasZipQuoteRequest = {
  depositChainId: 8453,
  depositWei: "1000000000000000",
  fromAddress: "0x1004000000000000000000000000000000000004",
  outboundChainId: 42161,
  toAddress: "0x1004000000000000000000000000000000000004"
};

describe("Gas.zip chains payload", () => {
  it("keeps outbound catalog chains and drops unsupported ids", () => {
    const chains = chainsFromGasZipPayload({
      chains: [
        {
          chainId: 8453,
          name: "Base",
          priceUsd: 3450,
          short: 54,
          symbol: "ETH"
        },
        {
          chainId: 845310001,
          name: "Base USDC",
          priceUsd: 1,
          short: 509,
          symbol: "USDC"
        },
        { chainId: 288, name: "Boba", priceUsd: 1, short: 200, symbol: "BOBA" },
        { chainId: 42161, name: "Arbitrum", short: 57, symbol: "ETH" }
      ]
    });

    expect([...chains.keys()]).toEqual([8453, 42161]);
    expect(chains.get(8453)?.priceUsd).toBe(3450);
    expect(chains.get(42161)?.priceUsd).toBe(0);
  });

  it("accepts Lens as a destination chain", () => {
    const chains = chainsFromGasZipPayload({
      chains: [
        {
          chainId: 232,
          name: "Lens",
          priceUsd: 0.02,
          short: 442,
          symbol: "GHO"
        }
      ]
    });

    expect(chains.get(232)?.symbol).toBe("GHO");
  });

  it("accepts outbound-only chains without a deposit forwarder", () => {
    const chains = chainsFromGasZipPayload({
      chains: [
        {
          chainId: 1776,
          name: "Injective",
          priceUsd: 5,
          short: 527,
          symbol: "INJ"
        }
      ]
    });

    expect(chains.has(1776)).toBe(true);
  });

  it("returns an empty map for malformed payloads", () => {
    expect(chainsFromGasZipPayload(null).size).toBe(0);
    expect(chainsFromGasZipPayload({ chains: "nope" }).size).toBe(0);
  });
});

describe("Gas.zip quote payload", () => {
  it("normalizes a millisecond expiry", () => {
    const now = 1_700_000_000_000;
    const expires = now + 45_000;

    expect(normalizeGasZipExpiresAt(expires, now)).toBe(expires);
  });

  it("converts a second expiry to milliseconds", () => {
    const now = 1_700_000_000_000;
    const expiresInSeconds = Math.floor(now / 1_000) + 45;

    expect(normalizeGasZipExpiresAt(expiresInSeconds, now)).toBe(
      expiresInSeconds * 1_000
    );
  });

  it("falls back when the expiry is missing or already past", () => {
    const now = 1_700_000_000_000;

    expect(normalizeGasZipExpiresAt(undefined, now)).toBe(
      now + GASZIP_QUOTE_MAX_AGE_MS
    );
    expect(normalizeGasZipExpiresAt(now - 1_000, now)).toBe(
      now + GASZIP_QUOTE_MAX_AGE_MS
    );
  });

  it("reads calldata, expected output and speed", () => {
    const now = 1_700_000_000_000;
    const quote = quoteFromGasZipPayload(
      {
        quote: {
          calldata: "0x02100400000000000000000000000000000000000400390037",
          expected: "5498052599999999",
          expires: now + 60_000,
          gas: "847400000000",
          speed: 7,
          usd: 19.008
        }
      },
      REQUEST,
      now
    );

    expect(quote).toEqual({
      calldata: "0x02100400000000000000000000000000000000000400390037",
      depositChainId: 8453,
      depositWei: "1000000000000000",
      expectedWei: "5498052599999999",
      expiresAt: now + 60_000,
      gasWei: "847400000000",
      quotedAt: now,
      speedSeconds: 7,
      toAddress: REQUEST.toAddress,
      usd: 19.008
    });
  });

  it("returns null when calldata or expected is missing", () => {
    expect(quoteFromGasZipPayload({ quote: null }, REQUEST)).toBeNull();
    expect(
      quoteFromGasZipPayload({ quote: { calldata: "0x01" } }, REQUEST)
    ).toBeNull();
  });

  it("rejects a deposit that would go to someone else", () => {
    const friend = "0xAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAb";
    const read = (calldata: string, toAddress: string) =>
      quoteFromGasZipPayload(
        { quote: { calldata, expected: "1" } },
        { ...REQUEST, toAddress }
      );

    // To whoever sends it.
    expect(read("0x010039", REQUEST.fromAddress)).not.toBeNull();
    expect(read("0x010039", friend)).toBeNull();
    // To the address it names.
    expect(read(`0x02${friend.slice(2)}0039`, friend)).not.toBeNull();
    expect(read(`0x02${REQUEST.fromAddress.slice(2)}0039`, friend)).toBeNull();
    expect(read(`0x03${friend.slice(2)}0039`, friend)).toBeNull();
  });
});

describe("refuelFromGasZipPayload", () => {
  const now = 1_700_000_000_000;
  const request = {
    depositChainId: 8453,
    depositWei: "3771000000000000",
    fromAddress: REQUEST.fromAddress,
    outboundChainIds: [42161, 232],
    toAddress: REQUEST.fromAddress
  };
  const legs = [
    { chain: 42161, expected: "1240000000000000", speed: 4, usd: 1.98 },
    { chain: 232, expected: "1920000000000000000", speed: 9, usd: 1.92 }
  ];
  const answer = (quote: Record<string, unknown>, failed?: unknown) => ({
    failed,
    quote: { calldata: "0x01003901ba", expires: now + 60_000, legs, ...quote }
  });

  it("adds the networks up and waits for the slowest", () => {
    const { failed, refuel } = refuelFromGasZipPayload(
      answer({}),
      request,
      now
    );

    expect(failed).toEqual([]);
    expect(refuel?.legs.map(({ chainId }) => chainId)).toEqual([42161, 232]);
    expect(refuel?.quote).toMatchObject({
      calldata: "0x01003901ba",
      depositWei: "3771000000000000",
      expectedWei: "1240000000000000",
      expiresAt: now + 60_000,
      speedSeconds: 9
    });
    expect(refuel?.quote.usd).toBeCloseTo(3.9);
  });

  it("does not make up a sum with a part of it missing", () => {
    const { refuel } = refuelFromGasZipPayload(
      answer({ legs: [legs[0], { ...legs[1], usd: undefined }] }),
      request,
      now
    );

    expect(refuel?.quote.usd).toBeNull();
  });

  it("takes only a deposit for exactly the networks asked for", () => {
    const read = (quote: Record<string, unknown>) =>
      refuelFromGasZipPayload(answer(quote), request, now).refuel;

    expect(read({ legs: [legs[0]] })).toBeNull();
    expect(read({ legs: [legs[0], legs[0]] })).toBeNull();
    expect(read({ legs: [...legs, { ...legs[0], chain: 10 }] })).toBeNull();
    expect(read({ legs: [legs[0], { ...legs[1], expected: "x" }] })).toBeNull();
    expect(read({ calldata: "0x01zz" })).toBeNull();
    expect(read({ calldata: `0x02${"ab".repeat(20)}003901ba` })).toBeNull();
  });

  it("names the networks that are out, and survives nonsense", () => {
    expect(
      refuelFromGasZipPayload({ failed: [232, "10", null] }, request)
    ).toEqual({ failed: [232], refuel: null });
    expect(refuelFromGasZipPayload(null, request)).toEqual({
      failed: [],
      refuel: null
    });
  });
});

describe("Gas.zip deposit status payload", () => {
  it("reads the deposit and outbound transactions", () => {
    const status = statusFromGasZipPayload({
      status: {
        deposit: {
          chain: 8453,
          hash: `0x${"a".repeat(64)}`,
          sender: REQUEST.fromAddress,
          status: "CONFIRMED",
          to: REQUEST.toAddress,
          value: "1000000000000000"
        },
        txs: [
          {
            cancelled: false,
            chain: 42161,
            hash: `0x${"b".repeat(64)}`,
            refund: false,
            status: "PENDING"
          }
        ]
      }
    });

    expect(status?.deposit.chain).toBe(8453);
    expect(status?.deposit.status).toBe("CONFIRMED");
    expect(status?.txs).toHaveLength(1);
    expect(status?.txs[0]?.chain).toBe(42161);
  });

  it("returns null without a deposit hash", () => {
    expect(statusFromGasZipPayload({ status: null })).toBeNull();
  });
});
