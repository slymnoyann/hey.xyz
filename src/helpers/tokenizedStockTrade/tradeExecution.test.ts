import { encodeFunctionData, UserRejectedRequestError } from "viem";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  awaitStepWithOnChainFallback,
  extractApproveSpender,
  isTradeBalanceSettled
} from "@/helpers/tokenizedStockTrade/tradeExecution";

const SPENDER = "0x1111111111111111111111111111111111111111" as const;

describe("extractApproveSpender", () => {
  it("extracts the spender address from standard ERC-20 approve calldata", () => {
    const data = encodeFunctionData({
      abi: [
        {
          inputs: [
            { name: "spender", type: "address" },
            { name: "amount", type: "uint256" }
          ],
          name: "approve",
          outputs: [{ name: "", type: "bool" }],
          stateMutability: "nonpayable",
          type: "function"
        }
      ] as const,
      args: [SPENDER, 10_000_000n],
      functionName: "approve"
    });

    expect(extractApproveSpender(data)?.toLowerCase()).toBe(
      SPENDER.toLowerCase()
    );
  });

  it("returns null for non-approve swap calldata", () => {
    expect(extractApproveSpender("0xdeadbeef0000")).toBeNull();
  });
});

describe("isTradeBalanceSettled", () => {
  it("detects buy settlement when token balance increases", () => {
    expect(
      isTradeBalanceSettled({
        postTradeTokenBalance: 105n,
        preTradeTokenBalance: 100n,
        side: "buy"
      })
    ).toBe(true);
    expect(
      isTradeBalanceSettled({
        postTradeTokenBalance: 100n,
        preTradeTokenBalance: 100n,
        side: "buy"
      })
    ).toBe(false);
  });

  it("detects sell settlement when token balance decreases", () => {
    expect(
      isTradeBalanceSettled({
        postTradeTokenBalance: 50n,
        preTradeTokenBalance: 100n,
        side: "sell"
      })
    ).toBe(true);
    expect(
      isTradeBalanceSettled({
        postTradeTokenBalance: 100n,
        preTradeTokenBalance: 100n,
        side: "sell"
      })
    ).toBe(false);
  });
});

describe("awaitStepWithOnChainFallback", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("resolves via receipt on the normal wallet path", async () => {
    const result = await awaitStepWithOnChainFallback({
      checkSettledOnChain: vi.fn(async () => false),
      sendAndConfirm: vi.fn(async () => "0xabc123" as const)
    });

    expect(result).toEqual({ hash: "0xabc123", settledVia: "receipt" });
  });

  it("settles on visibility return when mobile WalletConnect drops the tx hash", async () => {
    const listeners: Record<string, () => void> = {};
    const doc = {
      addEventListener: (type: string, cb: () => void) => {
        listeners[type] = cb;
      },
      removeEventListener: vi.fn(),
      visibilityState: "hidden"
    };
    vi.stubGlobal("document", doc);

    let onChainSettled = false;
    const promise = awaitStepWithOnChainFallback({
      checkSettledOnChain: async () => onChainSettled,
      // Simulates WalletConnect hanging forever after backgrounding.
      sendAndConfirm: () => new Promise(() => {})
    });

    onChainSettled = true;
    doc.visibilityState = "visible";
    listeners.visibilitychange?.();

    await expect(promise).resolves.toEqual({
      hash: null,
      settledVia: "onchain"
    });
  });

  it("settles via periodic polling if the wallet promise hangs without visibilitychange", async () => {
    let polls = 0;
    const promise = awaitStepWithOnChainFallback({
      checkSettledOnChain: async () => {
        polls += 1;
        return polls >= 2;
      },
      initialDelayMs: 1000,
      pollIntervalMs: 1000,
      sendAndConfirm: () => new Promise(() => {})
    });

    await vi.advanceTimersByTimeAsync(1000);
    await vi.advanceTimersByTimeAsync(1000);

    await expect(promise).resolves.toEqual({
      hash: null,
      settledVia: "onchain"
    });
  });

  it("rejects immediately on user rejection without polling", async () => {
    const checkSettledOnChain = vi.fn(async () => true);

    await expect(
      awaitStepWithOnChainFallback({
        checkSettledOnChain,
        sendAndConfirm: async () => {
          throw new UserRejectedRequestError(new Error("User rejected"));
        }
      })
    ).rejects.toMatchObject({ code: 4001 });

    expect(checkSettledOnChain).not.toHaveBeenCalled();
  });

  it("recovers cleanly when transport fails after the tx already landed on-chain", async () => {
    const result = await awaitStepWithOnChainFallback({
      checkSettledOnChain: vi.fn(async () => true),
      sendAndConfirm: async () => {
        throw new Error("WalletConnect socket closed");
      }
    });

    expect(result).toEqual({ hash: null, settledVia: "onchain" });
  });
});
