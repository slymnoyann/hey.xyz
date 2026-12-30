import { describe, expect, it } from "vitest";
import { NO_AMOUNT } from "@/helpers/bridge/amountEntry";
import { openingPair } from "@/helpers/bridge/assets";
import {
  buildBridgeInviteText,
  buildBridgeShareText,
  buildGasInviteText,
  formatShareAmount
} from "@/helpers/bridge/share";
import type { BridgeLeg } from "@/helpers/bridge/transferRecord";

const leg = (
  amount: bigint,
  symbol: string,
  chainName: string,
  chainId: number,
  decimals = 18
): BridgeLeg => ({
  amount: amount.toString(),
  chainId,
  chainLogo: null,
  chainName,
  decimals,
  explorer: null,
  symbol,
  tokenAddress: "0x0",
  tokenLogo: null,
  usd: null
});
const eth = leg(50_000_000_000_000_000n, "ETH", "Base", 8453);
const gho = leg(77_852_866_000_000_000_000n, "GHO", "Lens", 232);

describe("formatShareAmount", () => {
  it("keeps the figures that matter, in English", () => {
    expect(formatShareAmount(gho)).toBe("77.85");
    expect(formatShareAmount(leg(151_980_000_000_000n, "ETH", "Base", 1))).toBe(
      "0.000152"
    );
    expect(formatShareAmount(leg(1_234_567_891n, "USDC", "Base", 1, 6))).toBe(
      "1,234.57"
    );
  });
});

describe("buildBridgeShareText", () => {
  it("says what went, what came and how fast", () => {
    expect(buildBridgeShareText({ from: eth, seconds: 8, to: gho })).toBe(
      "Sent 0.05 $ETH from Base, got 77.85 $GHO on Lens in 8 seconds.\nHey takes no fee: https://hey.xyz/bridge"
    );
  });

  it("claims no time nobody saw", () => {
    expect(
      buildBridgeShareText({ from: eth, seconds: null, to: gho })
    ).toContain("on Lens.\n");
  });

  it("calls a trade on one network a swap", () => {
    expect(
      buildBridgeShareText({
        from: eth,
        seconds: 1,
        to: leg(77_800_000n, "USDC", "Base", 8453, 6)
      })
    ).toContain("Swapped 0.05 $ETH for 77.8 $USDC on Base in 1 second.");
  });
});

describe("gas for several networks", () => {
  it("counts the networks, not the coins", () => {
    expect(
      buildBridgeShareText({ from: eth, networks: 3, seconds: 8, to: gho })
    ).toBe(
      "Filled up gas on 3 networks with one transaction in 8 seconds.\nHey takes no fee: https://hey.xyz/bridge"
    );
    expect(buildGasInviteText(3)).toContain("on 3 networks");
    expect(buildGasInviteText(0)).toContain("on any network");
  });
});

describe("buildBridgeInviteText", () => {
  const pair = openingPair(null);

  it("says what the link has filled in", () => {
    expect(buildBridgeInviteText(pair, NO_AMOUNT)).toBe(
      "Send ETH from Base, get GHO on Lens. Hey takes no fee."
    );
    expect(
      buildBridgeInviteText(pair, {
        coins: "0.03",
        side: "from",
        text: "50",
        unit: "usd"
      })
    ).toBe("Send $50 of ETH from Base, get GHO on Lens. Hey takes no fee.");
    expect(
      buildBridgeInviteText(pair, {
        coins: "20",
        side: "to",
        text: "20",
        unit: "coin"
      })
    ).toBe("Send ETH from Base, get 20 GHO on Lens. Hey takes no fee.");
  });

  it("calls a trade on one network a swap", () => {
    expect(buildBridgeInviteText(openingPair("base"), NO_AMOUNT)).toBe(
      "Swap ETH for USDC on Base. Hey takes no fee."
    );
  });
});
