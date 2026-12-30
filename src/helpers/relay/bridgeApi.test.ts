import { describe, expect, it } from "vitest";
import {
  quoteFromRelayPayload,
  statusFromRelayPayload
} from "@/helpers/relay/bridgeApi";

const STEP = {
  chainId: 8453,
  data: "0xabcdef",
  id: "deposit",
  to: "0x1004000000000000000000000000000000000004",
  value: "0"
};

describe("quoteFromRelayPayload", () => {
  it("keeps a complete executable recipe", () => {
    const quote = quoteFromRelayPayload(
      {
        quote: {
          amountInUsd: 10,
          amountOut: "9900000",
          amountOutUsd: 9.9,
          feeUsd: 0.04,
          originChainId: 8453,
          requestId: "req_12345678",
          steps: [STEP],
          timeEstimateSeconds: 12
        }
      },
      6
    );

    expect(quote?.amountOut).toBe("9900000");
    expect(quote?.steps).toHaveLength(1);
    expect(quote?.receiveDecimals).toBe(6);
  });

  it("reads what a fixed receipt costs, and the coins that come along", () => {
    const read = (more: Record<string, unknown>) =>
      quoteFromRelayPayload(
        {
          quote: {
            amountOut: "100000000",
            originChainId: 8453,
            requestId: "req_12345678",
            steps: [STEP],
            ...more
          }
        },
        6
      );

    expect(
      read({
        amountIn: "100031000",
        gasTopUp: { amount: "1250000000000000", usd: 2 },
        gasUsd: 0.004,
        minimumOut: "99500000"
      })
    ).toMatchObject({
      amountIn: "100031000",
      gasTopUp: { amount: "1250000000000000", usd: 2 },
      gasUsd: 0.004,
      minimumOut: "99500000"
    });
    // An older proxy does not send them, and nonsense is as good as nothing.
    expect(read({})).toMatchObject({
      amountIn: null,
      gasTopUp: null,
      gasUsd: null,
      minimumOut: null
    });
    expect(
      read({
        amountIn: "-5",
        gasTopUp: { amount: "1.5", usd: 2 },
        minimumOut: 7
      })
    ).toMatchObject({ amountIn: null, gasTopUp: null, minimumOut: null });
  });

  it("rejects a quote with no steps", () => {
    expect(
      quoteFromRelayPayload(
        {
          quote: {
            amountOut: "1",
            originChainId: 1,
            requestId: "req_12345678",
            steps: []
          }
        },
        18
      )
    ).toBeNull();
  });

  it("rejects a step that cannot be signed", () => {
    expect(
      quoteFromRelayPayload(
        {
          quote: {
            amountOut: "1",
            originChainId: 1,
            requestId: "req_12345678",
            steps: [{ ...STEP, data: "not-hex" }]
          }
        },
        18
      )
    ).toBeNull();
  });
});

describe("statusFromRelayPayload", () => {
  it("reads a completed fill", () => {
    expect(
      statusFromRelayPayload({
        status: {
          fillTxHash:
            "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          requestId: "req_12345678",
          state: "DONE"
        }
      })?.state
    ).toBe("DONE");
  });

  it("rejects an unknown state", () => {
    expect(
      statusFromRelayPayload({
        status: { requestId: "req_12345678", state: "MAYBE" }
      })
    ).toBeNull();
  });
});
