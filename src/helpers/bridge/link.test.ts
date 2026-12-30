import { describe, expect, it } from "vitest";
import { type AmountEntry, NO_AMOUNT } from "@/helpers/bridge/amountEntry";
import { openingPair } from "@/helpers/bridge/assets";
import {
  buildBridgeLink,
  buildGasLink,
  readBridgeLink,
  withoutBridgeLink
} from "@/helpers/bridge/link";
import { BASE_USDC_ADDRESS } from "@/helpers/lifi/bridgePage";
import { LIFI_NATIVE_TOKEN_ADDRESS } from "@/helpers/lifi/types";

const ARB_USDC = "0xaf88d065e77c8cC2239327C5EDb3A432268e5831";
const FRIEND = `0x${"ab".repeat(20)}`;
const read = (path: string) => {
  const url = new URL(path, "https://hey.xyz");
  const slug = url.pathname.split("/")[2] ?? null;

  return readBridgeLink(url.searchParams, openingPair(slug));
};
const entry = (patch: Partial<AmountEntry>): AmountEntry => ({
  ...NO_AMOUNT,
  ...patch
});

describe("readBridgeLink", () => {
  it("leaves a plain page alone", () => {
    expect(read("/bridge")).toBeNull();
    expect(read("/bridge/base?token=eth")).toBeNull();
    expect(read("/bridge?utm_source=x")).toBeNull();
  });

  it("fills in both sides and the amount", () => {
    const link = read(
      `/bridge/arbitrum?from=base&send=${BASE_USDC_ADDRESS}&get=${ARB_USDC}&amount=50&in=usd&side=get`
    );

    expect(link?.pair.from.chain.name).toBe("Base");
    expect(link?.pair.from.token?.symbol).toBe("USDC");
    expect(link?.pair.to.chain.id).toBe(42161);
    // Not known by heart, so it is looked up before it gets a name.
    expect(link?.pair.to.token).toBeNull();
    expect(link?.wanted).toEqual({ to: ARB_USDC });
    expect(link?.amount).toEqual({ side: "to", text: "50", unit: "usd" });
  });

  it("takes a network by its number, and none it does not know", () => {
    expect(read("/bridge/lens?from=10")?.pair.from.chain.id).toBe(10);
    expect(read("/bridge/lens?from=nowhere")?.pair.from.chain.id).toBe(8453);
  });

  it("takes the network's own coin by its address", () => {
    expect(
      read(`/bridge/base?from=ethereum&get=${LIFI_NATIVE_TOKEN_ADDRESS}`)?.pair
        .to.token?.symbol
    ).toBe("ETH");
  });

  it("ignores amounts and addresses that are none", () => {
    for (const amount of ["-1", "1e9", "0", "abc", "1,5"]) {
      expect(read(`/bridge?amount=${amount}`)?.amount).toBeNull();
    }
    expect(read("/bridge?recipient=ada")?.recipient).toBeNull();
    expect(read(`/bridge?recipient=${FRIEND}`)?.recipient).toBe(FRIEND);
  });
});

describe("buildBridgeLink", () => {
  it("comes back as the same form", () => {
    const pair = openingPair("base");
    const url = buildBridgeLink({
      entry: entry({ coins: "0.03", text: "50", unit: "usd" }),
      pair,
      recipient: FRIEND
    });
    const link = read(url);

    expect(url).toContain("/bridge/base?from=base");
    expect(link?.pair.from.token?.symbol).toBe("ETH");
    expect(link?.pair.to.token?.symbol).toBe("USDC");
    expect(link?.amount).toEqual({ side: "from", text: "50", unit: "usd" });
    expect(link?.recipient).toBe(FRIEND);
  });

  it("is as short as it can be", () => {
    expect(
      buildBridgeLink({ entry: NO_AMOUNT, pair: openingPair(null) })
    ).toMatch(/\/bridge\/lens\?from=base$/);
  });

  it("names Base's own coin, because Base's page opens with another", () => {
    const pair = openingPair("base", true);
    const url = buildBridgeLink({ entry: NO_AMOUNT, pair });

    expect(read(url)?.pair.to.token?.symbol).toBe("ETH");
    expect(read(url)?.pair.from.chain.name).toBe("Ethereum");
  });
});

describe("buildGasLink", () => {
  it("comes back as the same networks and the same sum", () => {
    const url = buildGasLink({
      eachUsd: 5,
      from: openingPair(null).from,
      targets: [42161, 10]
    });

    expect(read(url)?.gas).toEqual({ eachUsd: 5, targets: [42161, 10] });
    expect(read("/bridge?gas=arbitrum,nowhere,arbitrum")?.gas?.targets).toEqual(
      [42161]
    );
    expect(read("/bridge?amount=5")?.gas).toBeNull();
  });
});

describe("withoutBridgeLink", () => {
  it("takes out only what it had put in", () => {
    expect(
      withoutBridgeLink(
        new URLSearchParams(`amount=5&from=base&token=eth&recipient=${FRIEND}`)
      ).toString()
    ).toBe("token=eth");
  });
});
