import type { Address, Hex } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BASE_BUILDER_CODE_DATA_SUFFIX } from "@/helpers/baseBuilderCode";

const BASE_CHAIN_ID = 8453;
const ARBITRUM_CHAIN_ID = 42161;
const SUFFIX_HEX = BASE_BUILDER_CODE_DATA_SUFFIX.slice(2);
const OWNER: Address = "0x1111111111111111111111111111111111111111";
const SPENDER: Address = "0x2222222222222222222222222222222222222222";
const TOKEN: Address = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const TX_HASH: Hex =
  "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

const sentTxs: Array<{
  chain?: { id: number };
  data?: Hex;
  gas?: bigint;
  to?: Address;
  value?: bigint;
}> = [];

vi.mock("@/components/Common/Providers/Web3Provider", () => ({
  wagmiConfig: {}
}));

vi.mock("wagmi/actions", () => ({
  getAccount: vi.fn(() => ({ chainId: BASE_CHAIN_ID })),
  switchChain: vi.fn(async () => undefined)
}));

vi.mock("@/helpers/walletConnectionResilience", () => ({
  getWalletClientWithRetry: vi.fn(async () => ({
    account: { address: OWNER },
    sendTransaction: async (tx: (typeof sentTxs)[number]) => {
      sentTxs.push(tx);
      return TX_HASH;
    }
  }))
}));

vi.mock("viem", async (importOriginal) => {
  const actual = await importOriginal<typeof import("viem")>();
  return {
    ...actual,
    createPublicClient: vi.fn(() => ({
      getBlockNumber: vi.fn(async () => 1n),
      getTransactionCount: vi.fn(async () => 1),
      readContract: vi.fn(async () => 0n)
    }))
  };
});

vi.mock("@/helpers/waitForReceipt", () => ({
  waitForReceipt: vi.fn(async () => ({ status: "success" }))
}));

const { executeAcrossQuote } = await import("@/helpers/across/execute");
const { executeRelayQuote } = await import("@/helpers/relay/execute");
const { executeLifiQuote } = await import("@/helpers/lifi/execute");

describe("Bridge & Swap Base-only ERC-8021 builder code attribution", () => {
  beforeEach(() => {
    sentTxs.length = 0;
  });

  it("Across: appends builder code to approve and depositV3 ONLY on Base", async () => {
    const baseQuote = {
      destinationChainId: ARBITRUM_CHAIN_ID,
      exclusiveRelayer: "0x0000000000000000000000000000000000000000",
      exclusivityDeadline: 0,
      fillDeadline: 1_900_000_000,
      inputAmount: "1000000",
      inputToken: TOKEN,
      isNative: false,
      message: "0x",
      originChainId: BASE_CHAIN_ID,
      outputAmount: "995000",
      outputToken: TOKEN,
      quoteTimestamp: 1_800_000_000,
      recipient: OWNER,
      spokePoolAddress: SPENDER
    };

    await executeAcrossQuote(baseQuote);
    expect(sentTxs).toHaveLength(2);
    expect(sentTxs[0].data?.endsWith(SUFFIX_HEX)).toBe(true);
    expect(sentTxs[1].data?.endsWith(SUFFIX_HEX)).toBe(true);

    sentTxs.length = 0;
    await executeAcrossQuote({
      ...baseQuote,
      destinationChainId: BASE_CHAIN_ID,
      originChainId: ARBITRUM_CHAIN_ID
    });
    expect(sentTxs).toHaveLength(2);
    expect(sentTxs[0].data?.endsWith(SUFFIX_HEX)).toBe(false);
    expect(sentTxs[1].data?.endsWith(SUFFIX_HEX)).toBe(false);
  });

  it("Relay: appends builder code to all steps ONLY on Base", async () => {
    const approveData: Hex = "0x095ea7b30000000000000000000000001234";
    const depositData: Hex = "0xdeadbeef0000000000000000000000005678";

    await executeRelayQuote({
      steps: [
        {
          chainId: BASE_CHAIN_ID,
          data: approveData,
          id: "approve",
          to: TOKEN,
          value: "0"
        },
        {
          chainId: BASE_CHAIN_ID,
          data: depositData,
          id: "deposit",
          to: SPENDER,
          value: "0"
        }
      ]
    });
    expect(sentTxs).toHaveLength(2);
    expect(sentTxs[0].data).toBe(`${approveData}${SUFFIX_HEX}`);
    expect(sentTxs[1].data).toBe(`${depositData}${SUFFIX_HEX}`);

    sentTxs.length = 0;
    await executeRelayQuote({
      steps: [
        {
          chainId: ARBITRUM_CHAIN_ID,
          data: approveData,
          id: "approve",
          to: TOKEN,
          value: "0"
        },
        {
          chainId: ARBITRUM_CHAIN_ID,
          data: depositData,
          id: "deposit",
          to: SPENDER,
          value: "0"
        }
      ]
    });
    expect(sentTxs).toHaveLength(2);
    expect(sentTxs[0].data).toBe(approveData);
    expect(sentTxs[1].data).toBe(depositData);
  });

  it("LI.FI: appends builder code and gas buffer ONLY on Base", async () => {
    const swapData: Hex = "0xcafebabe0000000000000000000000009999";
    const makeLifiQuote = (fromChainId: number) => ({
      approvalAddress: SPENDER,
      fromAmount: "1000000",
      fromChainId,
      fromToken: { address: TOKEN, decimals: 6, symbol: "USDC" },
      toAmount: "995000",
      toAmountMin: "990000",
      toChainId:
        fromChainId === BASE_CHAIN_ID ? ARBITRUM_CHAIN_ID : BASE_CHAIN_ID,
      toToken: { address: TOKEN, decimals: 6, symbol: "USDC" },
      transactionRequest: {
        chainId: fromChainId,
        data: swapData,
        gasLimit: "200000",
        to: SPENDER,
        value: "0"
      }
    });

    await executeLifiQuote(makeLifiQuote(BASE_CHAIN_ID) as never);
    expect(sentTxs).toHaveLength(2);
    expect(sentTxs[0].data?.endsWith(SUFFIX_HEX)).toBe(true);
    expect(sentTxs[1].data).toBe(`${swapData}${SUFFIX_HEX}`);
    expect(sentTxs[1].gas).toBe(201_000n);

    sentTxs.length = 0;
    await executeLifiQuote(makeLifiQuote(ARBITRUM_CHAIN_ID) as never);
    expect(sentTxs).toHaveLength(2);
    expect(sentTxs[0].data?.endsWith(SUFFIX_HEX)).toBe(false);
    expect(sentTxs[1].data).toBe(swapData);
    expect(sentTxs[1].gas).toBe(200_000n);
  });
});
