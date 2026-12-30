import { describe, expect, it } from "vitest";
import {
  bridgeTokenLogo,
  freshAsset,
  isSameCoin,
  openingPair,
  pickAsset,
  startingToken
} from "@/helpers/bridge/assets";
import { BASE_USDC_ADDRESS } from "@/helpers/lifi/bridgePage";
import {
  LIFI_NATIVE_TOKEN_ADDRESS,
  type LifiChain,
  type LifiToken
} from "@/helpers/lifi/types";

const token = (symbol: string, address: string, priceUSD = "1"): LifiToken => ({
  address,
  chainId: 8453,
  coinKey: symbol,
  decimals: 18,
  logoURI: `https://logo.test/${symbol}.png`,
  name: symbol,
  priceUSD,
  symbol
});
const eth = token("ETH", LIFI_NATIVE_TOKEN_ADDRESS, "1500");
const usdc = token("USDC", BASE_USDC_ADDRESS);
const weth = token("WETH", "0x4200000000000000000000000000000000000006");

describe("openingPair", () => {
  it("opens on Base ETH to Lens GHO without any list", () => {
    const { from, to } = openingPair(null);

    expect([from.chain.name, from.token?.symbol]).toEqual(["Base", "ETH"]);
    expect([to.chain.name, to.token?.symbol]).toEqual(["Lens", "GHO"]);
  });

  it("sends a network's page to that network's own coin", () => {
    const { to } = openingPair("polygon");

    expect([to.chain.id, to.token?.symbol]).toEqual([137, "POL"]);
  });

  it("brings ETH to Base for whoever needs it there", () => {
    const { from, to } = openingPair("base", true);

    expect([from.chain.name, from.token?.symbol]).toEqual(["Ethereum", "ETH"]);
    expect([to.chain.name, to.token?.symbol]).toEqual(["Base", "ETH"]);
  });

  it("swaps to USDC on the Base page and falls back for an unknown one", () => {
    const { from, to } = openingPair("base");

    expect(to.chain.id).toBe(from.chain.id);
    expect(to.token?.symbol).toBe("USDC");
    expect(openingPair("nowhere").to.chain.name).toBe("Lens");
  });
});

describe("freshAsset", () => {
  const chain: LifiChain = {
    ...openingPair(null).from.chain,
    blockExplorerUrl: "https://basescan.org",
    nativeToken: eth
  };

  it("keeps what is picked until the lists arrive", () => {
    const { from } = openingPair(null);

    expect(freshAsset(from, [], () => [])).toEqual(from);
  });

  it("takes the price from the network list, or the newer token list", () => {
    const { from } = openingPair(null);

    expect(freshAsset(from, [chain], () => []).token?.priceUSD).toBe("1500");
    expect(
      freshAsset(from, [chain], () => [{ ...eth, priceUSD: "1600" }]).token
        ?.priceUSD
    ).toBe("1600");
  });
});

describe("pickAsset", () => {
  it("swaps the sides when the other side's asset is picked", () => {
    const pair = openingPair(null);

    expect(pickAsset(pair, "from", pair.to)).toEqual({
      from: pair.to,
      to: pair.from
    });
    expect(pickAsset(pair, "to", pair.from)).toEqual({
      from: pair.to,
      to: pair.from
    });
  });

  it("changes only the side it was asked for", () => {
    const pair = openingPair(null);
    const asset = { chain: pair.from.chain, token: usdc };

    expect(pickAsset(pair, "to", asset)).toEqual({
      from: pair.from,
      to: asset
    });
  });
});

describe("startingToken", () => {
  it("starts on the network's own coin, or a dollar beside the one it avoids", () => {
    expect(startingToken([weth, eth, usdc], null)?.symbol).toBe("ETH");
    expect(startingToken([weth, eth, usdc], eth)?.symbol).toBe("USDC");
    expect(startingToken([weth, eth], usdc)?.symbol).toBe("WETH");
    expect(startingToken([eth], eth)).toBeNull();
  });
});

describe("bridgeTokenLogo", () => {
  it("never puts a known mark on a copy of a token", () => {
    expect(bridgeTokenLogo(eth)).toBe("/tokens/eth.svg");
    expect(bridgeTokenLogo(usdc)).toBe("/tokens/usdc.svg");
    expect(bridgeTokenLogo({ ...token("USDC", "0xbad"), coinKey: null })).toBe(
      "https://logo.test/USDC.png"
    );
    expect(bridgeTokenLogo(token("ETH", "0xbad"))).toBe(
      "https://logo.test/ETH.png"
    );
  });
});

describe("isSameCoin", () => {
  it("tells a move from a trade", () => {
    expect(isSameCoin(eth, { ...eth, chainId: 1 })).toBe(true);
    expect(isSameCoin(eth, weth)).toBe(false);
  });
});
