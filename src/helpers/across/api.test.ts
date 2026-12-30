import { describe, expect, it } from "vitest";
import {
  quoteFromAcrossPayload,
  statusFromAcrossPayload
} from "@/helpers/across/api";

const QUOTE = {
  destinationChainId: 1,
  estimatedFillTimeSec: 8,
  exclusiveRelayer: "0xfd03abcadaf3f930fa4e37eb2f6ea3a44a41b7f0",
  exclusivityDeadline: 1_700_000_012,
  fillDeadline: 1_700_000_600,
  inputAmount: "10000000000000000",
  inputToken: "0x4200000000000000000000000000000000000006",
  isNative: true,
  message: "0x",
  originChainId: 8453,
  outputAmount: "9980000000000000",
  outputToken: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
  quoteTimestamp: 1_700_000_000,
  recipient: "0x1004000000000000000000000000000000000004",
  spokePoolAddress: "0x09aea4b2242abc8bb4bb78d537a67a245a7bec64"
};

describe("quoteFromAcrossPayload", () => {
  it("keeps the deposit arguments the wallet signs", () => {
    const quote = quoteFromAcrossPayload({ quote: QUOTE }, 18);

    expect(quote?.outputAmount).toBe("9980000000000000");
    expect(quote?.spokePoolAddress).toBe(QUOTE.spokePoolAddress);
    expect(quote?.isNative).toBe(true);
    expect(quote?.receiveDecimals).toBe(18);
  });

  it("rejects a quote missing the spoke pool", () => {
    expect(
      quoteFromAcrossPayload(
        { quote: { ...QUOTE, spokePoolAddress: "pool" } },
        18
      )
    ).toBeNull();
  });
});

describe("statusFromAcrossPayload", () => {
  it("reads a filled deposit", () => {
    expect(
      statusFromAcrossPayload({
        status: {
          fillTxHash:
            "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
          state: "DONE"
        }
      })?.fillTxHash
    ).toMatch(/^0xbb/);
  });

  it("rejects an unknown state", () => {
    expect(statusFromAcrossPayload({ status: { state: "queued" } })).toBeNull();
  });
});
