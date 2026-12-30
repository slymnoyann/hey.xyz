import type { Address } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ACCOUNT = "0x1111111111111111111111111111111111111111" as Address;
const SIGNER = "0x2222222222222222222222222222222222222222" as Address;

const getSignlessSession = vi.fn();
const isSessionKeyAccountManager = vi.fn();

vi.mock("@/helpers/signless/signlessSessionStore", () => ({
  getSignlessSession
}));
vi.mock("@/helpers/signless/isSessionKeyAccountManager", () => ({
  default: isSessionKeyAccountManager
}));

const listeners = new Set<() => void>();
vi.stubGlobal("window", {
  addEventListener: (_: string, listener: () => void) =>
    listeners.add(listener),
  dispatchEvent: () => {
    for (const listener of listeners) listener();
    return true;
  },
  removeEventListener: (_: string, listener: () => void) =>
    listeners.delete(listener)
});

const {
  assertSignlessSessionHealthy,
  checkSignlessSessionHealth,
  clearSignlessSessionHealthCache,
  isSignlessSessionHealthy,
  subscribeSignlessHealthRecheck
} = await import("./ensureSignlessSessionHealth");

describe("signless session health", () => {
  beforeEach(() => {
    getSignlessSession.mockReset();
    isSessionKeyAccountManager.mockReset();
    clearSignlessSessionHealthCache();
  });

  it("reports no local session without asking the network", async () => {
    getSignlessSession.mockReturnValue(undefined);

    const health = await checkSignlessSessionHealth(ACCOUNT);

    expect(isSignlessSessionHealthy(health)).toBe(false);
    expect(isSessionKeyAccountManager).not.toHaveBeenCalled();
  });

  it("reuses a recent status read for the same signer", async () => {
    getSignlessSession.mockReturnValue({ signerAddress: SIGNER });
    isSessionKeyAccountManager.mockResolvedValue(true);

    await checkSignlessSessionHealth(ACCOUNT);
    const health = await checkSignlessSessionHealth(ACCOUNT);

    expect(isSignlessSessionHealthy(health)).toBe(true);
    expect(isSessionKeyAccountManager).toHaveBeenCalledTimes(1);
  });

  it("asks the shell to show the repair gate when a transaction finds it broken", async () => {
    const onRecheck = vi.fn();
    const unsubscribe = subscribeSignlessHealthRecheck(onRecheck);
    getSignlessSession.mockReturnValue({ signerAddress: SIGNER });
    isSessionKeyAccountManager.mockResolvedValue(false);

    await expect(assertSignlessSessionHealthy(ACCOUNT)).rejects.toMatchObject({
      name: "SignlessSessionUnhealthyError"
    });
    expect(onRecheck).toHaveBeenCalledTimes(1);

    getSignlessSession.mockReturnValue(undefined);
    await expect(assertSignlessSessionHealthy(ACCOUNT)).rejects.toThrow();
    expect(onRecheck).toHaveBeenCalledTimes(2);

    unsubscribe();
  });
});
