import type { Address } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ACCOUNT = "0x1111111111111111111111111111111111111111" as Address;

const assertSignlessSessionHealthy = vi.fn();
const createSignlessWalletClient = vi.fn();
const getWalletClientWithRetry = vi.fn();

vi.mock("@/helpers/signless/ensureSignlessSessionHealth", () => ({
  assertSignlessSessionHealthy
}));
vi.mock("@/helpers/signless/recordManagerUsage", () => ({
  recordSignlessSignerUsage: vi.fn()
}));
vi.mock("@/helpers/signless/signlessTransactionSender", () => ({
  canUsePrefilledCustomSignature: () => false,
  createSignlessWalletClient,
  tryCreateSignlessWalletClientForRaw: vi.fn()
}));
vi.mock("@/helpers/walletConnectionResilience", () => ({
  getWalletClientWithRetry
}));
vi.mock("@/data/chain", () => ({ CHAIN: { id: 232 } }));

const { resolveTransactionWalletClient } = await import(
  "./resolveTransactionWalletClient"
);

const ownerWallet = { account: { address: ACCOUNT } };
const signlessWallet = { account: { address: "0xsession" } };

describe("resolveTransactionWalletClient", () => {
  beforeEach(() => {
    assertSignlessSessionHealthy.mockReset();
    createSignlessWalletClient.mockReset();
    getWalletClientWithRetry.mockReset();
  });

  it("signs with the session key when it is healthy", async () => {
    assertSignlessSessionHealthy.mockResolvedValue({
      privateKey: "0xkey",
      signerAddress: "0xsession"
    });
    createSignlessWalletClient.mockResolvedValue(signlessWallet);

    const client = await resolveTransactionWalletClient({
      accountAddress: ACCOUNT,
      isSignlessEnabled: true,
      onError: vi.fn(),
      wagmiConfig: {} as never
    });

    expect(client).toBe(signlessWallet);
    expect(getWalletClientWithRetry).not.toHaveBeenCalled();
  });

  it("falls back to the owner wallet when the session is broken", async () => {
    assertSignlessSessionHealthy.mockRejectedValue(new Error("missing"));
    getWalletClientWithRetry.mockResolvedValue(ownerWallet);

    const client = await resolveTransactionWalletClient({
      accountAddress: ACCOUNT,
      isSignlessEnabled: true,
      onError: vi.fn(),
      wagmiConfig: {} as never
    });

    expect(client).toBe(ownerWallet);
  });

  it("reports a missing wallet once and returns null", async () => {
    getWalletClientWithRetry.mockResolvedValue(null);
    const onError = vi.fn();

    const client = await resolveTransactionWalletClient({
      accountAddress: ACCOUNT,
      onError,
      wagmiConfig: {} as never
    });

    expect(client).toBeNull();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(assertSignlessSessionHealthy).not.toHaveBeenCalled();
  });
});
