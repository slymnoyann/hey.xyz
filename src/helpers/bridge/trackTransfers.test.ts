import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trackBridgeTransfers } from "@/helpers/bridge/trackTransfers";
import type { BridgeTransfer } from "@/helpers/bridge/transferRecord";
import { bridgeTransferStore } from "@/store/persisted/useBridgeTransferStore";

const readBridgeTransferStatus = vi.fn();
const readOriginOutcome = vi.fn();
const readTokenBalance = vi.fn();

vi.mock("@/helpers/bridge/transfer", () => ({
  readBridgeTransferStatus: (...args: unknown[]) =>
    readBridgeTransferStatus(...args)
}));
vi.mock("@/helpers/bridge/readTokenBalance", () => ({
  readTokenBalance: (...args: unknown[]) => readTokenBalance(...args)
}));
vi.mock("@/helpers/bridge/originOutcome", () => ({
  readOriginOutcome: (...args: unknown[]) => readOriginOutcome(...args)
}));

let count = 0;
const HOUR = 60 * 60_000;
const leg = {
  amount: "1",
  chainId: 8453,
  chainLogo: null,
  chainName: "Base",
  decimals: 18,
  explorer: null,
  symbol: "ETH",
  tokenAddress: "0x0",
  tokenLogo: null,
  usd: null
};
const send = (
  sentAt = Date.now(),
  more: Partial<BridgeTransfer> = {}
): string => {
  count += 1;
  const hash = `0x${count.toString(16).padStart(64, "0")}`;
  const transfer: BridgeTransfer = {
    from: leg,
    gasTopUp: null,
    hash,
    minimum: null,
    owner: "0x1",
    person: null,
    recipient: "0x1",
    seconds: 1,
    sentAt,
    to: { ...leg, chainId: 232 },
    tracking: { provider: "gaszip" },
    via: "Gas.zip",
    ...more
  };

  bridgeTransferStore.getState().addTransfer(transfer);
  return hash;
};
const find = (id: string) =>
  bridgeTransferStore.getState().transfers.find((record) => record.id === id);
const status = (state: string, receivingUrl: string | null = null) => ({
  receivingUrl,
  sendingUrl: "https://basescan.org/tx/1",
  state
});

describe("trackBridgeTransfers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    readOriginOutcome.mockResolvedValue(null);
    readTokenBalance.mockResolvedValue(0n);
    readBridgeTransferStatus.mockResolvedValue(status("PENDING"));
  });

  afterEach(async () => {
    // Lets every watch that is still running see its end.
    readBridgeTransferStatus.mockResolvedValue(status("DONE"));
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    bridgeTransferStore
      .getState()
      .clearTransfers(
        bridgeTransferStore.getState().transfers.map(({ id }) => id)
      );
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("follows a transfer to its end and says how long it took", async () => {
    const id = send();

    trackBridgeTransfers();
    // Asking for the same thing twice makes no second watch.
    trackBridgeTransfers();
    await vi.advanceTimersByTimeAsync(4600);
    expect(readBridgeTransferStatus).toHaveBeenCalledTimes(4);
    expect(find(id)).toMatchObject({
      sendingUrl: "https://basescan.org/tx/1",
      state: "PENDING"
    });

    readBridgeTransferStatus.mockResolvedValue(
      status("DONE", "https://explorer.lens.xyz/tx/2")
    );
    await vi.advanceTimersByTimeAsync(1500);
    expect(find(id)).toMatchObject({
      receivingUrl: "https://explorer.lens.xyz/tx/2",
      state: "DONE",
      tookSeconds: 6
    });

    const asked = readBridgeTransferStatus.mock.calls.length;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(readBridgeTransferStatus).toHaveBeenCalledTimes(asked);
  });

  it("makes up no time for one it had not seen leave", async () => {
    const id = send(Date.now() - 5 * 60_000);

    readBridgeTransferStatus.mockResolvedValue(status("DONE"));
    trackBridgeTransfers();
    await vi.advanceTimersByTimeAsync(10);
    expect(find(id)).toMatchObject({ state: "DONE", tookSeconds: null });
  });

  it("goes on when a provider does not answer", async () => {
    const id = send();

    readBridgeTransferStatus
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(null)
      .mockResolvedValue(status("REFUNDED"));
    trackBridgeTransfers();
    await vi.advanceTimersByTimeAsync(3100);
    expect(find(id)?.state).toBe("REFUNDED");
  });

  it("knows a transaction that was cancelled or sped up", async () => {
    const lost = send();
    readOriginOutcome.mockResolvedValueOnce({ hash: lost, isLost: true });
    trackBridgeTransfers();
    await vi.advanceTimersByTimeAsync(10);
    expect(find(lost)?.state).toBe("FAILED");

    const quick = send();
    const next = `0x${"f".repeat(64)}`;
    readOriginOutcome.mockResolvedValueOnce({ hash: next, isLost: false });
    trackBridgeTransfers();
    await vi.advanceTimersByTimeAsync(4000);
    // The same transfer, under the hash it goes by now.
    expect(find(quick)).toMatchObject({ hash: next, state: "PENDING" });
    expect(readBridgeTransferStatus).toHaveBeenLastCalledWith(
      expect.objectContaining({ hash: next })
    );
  });

  it("stops asking about one nobody has heard of for a day", async () => {
    const id = send(Date.now() - 25 * HOUR);

    trackBridgeTransfers();
    await vi.advanceTimersByTimeAsync(10);
    expect(find(id)?.state).toBe("STALE");
    expect(readBridgeTransferStatus).not.toHaveBeenCalled();
  });

  describe("when its carrier has lost sight of it", () => {
    const relay = { provider: "relay", requestId: "0x1" } as const;
    const url = "https://basescan.org/tx/swap";

    it("takes the network's word for a swap within it", async () => {
      const id = send(Date.now(), { to: leg, tracking: relay });

      // Relay goes on saying "waiting" for as long as anyone asks.
      trackBridgeTransfers();
      await vi.advanceTimersByTimeAsync(3000);
      expect(find(id)?.state).toBe("PENDING");

      readOriginOutcome.mockResolvedValue({ hash: id, isLost: false, url });
      await vi.advanceTimersByTimeAsync(1500);
      expect(find(id)).toMatchObject({
        sendingUrl: url,
        state: "DONE",
        tookSeconds: 5
      });
    });

    it("finishes one that was stuck since long ago", async () => {
      const id = send(Date.now() - 20 * 60_000, { to: leg, tracking: relay });

      readOriginOutcome.mockResolvedValue({ hash: id, isLost: false, url });
      trackBridgeTransfers();
      await vi.advanceTimersByTimeAsync(10);
      expect(find(id)).toMatchObject({ state: "DONE", tookSeconds: null });
    });

    it("does not take leaving for arriving", async () => {
      const outcome = { isLost: false, url };
      const abroad = send(Date.now(), { tracking: relay });
      const paidLater = send(Date.now(), {
        to: leg,
        tracking: { ...relay, isFilledLater: true }
      });

      readOriginOutcome.mockImplementation(async (_: number, hash: string) => ({
        ...outcome,
        hash
      }));
      trackBridgeTransfers();
      await vi.advanceTimersByTimeAsync(30_000);
      expect(find(abroad)?.state).toBe("PENDING");
      expect(find(paidLater)?.state).toBe("PENDING");
    });

    it("sees the money where it was to go", async () => {
      const id = send(Date.now(), {
        to: { ...leg, amount: "1000", before: "50", chainId: 232 }
      });

      readTokenBalance.mockResolvedValue(1029n);
      trackBridgeTransfers();
      await vi.advanceTimersByTimeAsync(3000);
      expect(find(id)?.state).toBe("PENDING");

      // The fee for something else was paid from it: still the same money.
      readTokenBalance.mockResolvedValue(1030n);
      await vi.advanceTimersByTimeAsync(1500);
      expect(find(id)).toMatchObject({ state: "DONE", tookSeconds: 5 });
    });

    it("believes the money rather than a carrier that calls it failed", async () => {
      const id = send(Date.now(), {
        to: { ...leg, amount: "1000", before: "0", chainId: 232 }
      });

      readBridgeTransferStatus.mockResolvedValue(status("FAILED"));
      readTokenBalance.mockResolvedValue(1000n);
      trackBridgeTransfers();
      await vi.advanceTimersByTimeAsync(10);
      expect(find(id)?.state).toBe("DONE");
    });

    it("does not count one arrival for two transfers", async () => {
      const to = { ...leg, amount: "1000", before: "0", chainId: 232 };
      const first = send(Date.now(), { to });
      const second = send(Date.now(), { to });

      readTokenBalance.mockResolvedValue(1000n);
      trackBridgeTransfers();
      await vi.advanceTimersByTimeAsync(10_000);
      expect(find(first)?.state).toBe("PENDING");
      expect(find(second)?.state).toBe("PENDING");
    });
  });

  it("asks a network again that did not say in time", async () => {
    const id = send();

    trackBridgeTransfers();
    await vi.advanceTimersByTimeAsync(10_000);
    readOriginOutcome.mockResolvedValue({ hash: id, isLost: true, url: null });
    await vi.advanceTimersByTimeAsync(1500);
    expect(find(id)?.state).toBe("FAILED");
  });

  it("looks at once when someone comes back to the page", async () => {
    const page = Object.assign(new EventTarget(), {
      visibilityState: "visible"
    });
    vi.stubGlobal("document", page);
    vi.stubGlobal(
      "window",
      Object.assign(new EventTarget(), {
        clearTimeout: globalThis.clearTimeout,
        setTimeout: globalThis.setTimeout
      })
    );
    const id = send(Date.now() - 15 * 60_000);

    trackBridgeTransfers();
    await vi.advanceTimersByTimeAsync(5000);
    const asked = readBridgeTransferStatus.mock.calls.length;
    await vi.advanceTimersByTimeAsync(5000);
    expect(readBridgeTransferStatus).toHaveBeenCalledTimes(asked);

    readBridgeTransferStatus.mockResolvedValue(status("DONE"));
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(10);
    expect(find(id)?.state).toBe("DONE");
  });

  it("does not wait for a question that fell asleep", async () => {
    const page = Object.assign(new EventTarget(), {
      visibilityState: "visible"
    });
    vi.stubGlobal("document", page);
    vi.stubGlobal(
      "window",
      Object.assign(new EventTarget(), {
        clearTimeout: globalThis.clearTimeout,
        setTimeout: globalThis.setTimeout
      })
    );
    const id = send();

    readBridgeTransferStatus.mockReturnValueOnce(new Promise(() => undefined));
    trackBridgeTransfers();
    await vi.advanceTimersByTimeAsync(8000);
    expect(readBridgeTransferStatus).toHaveBeenCalledTimes(1);

    readBridgeTransferStatus.mockResolvedValue(status("DONE"));
    page.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(10);
    expect(find(id)?.state).toBe("DONE");
  });
});
