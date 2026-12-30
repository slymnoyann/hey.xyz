import { describe, expect, it, vi } from "vitest";
import { openingPair } from "@/helpers/bridge/assets";
import { bridgeLeg, readBridgeTransferStatus } from "@/helpers/bridge/transfer";
import type { BridgeTransfer } from "@/helpers/bridge/transferRecord";

const fetchLifiStatus = vi.fn();
const fetchRelayBridgeStatus = vi.fn();
const fetchAcrossStatus = vi.fn();
const fetchGasZipDeposit = vi.fn();

vi.mock("@/helpers/lifi/api", () => ({
  fetchLifiStatus: (...args: unknown[]) => fetchLifiStatus(...args)
}));
vi.mock("@/helpers/relay/bridgeApi", () => ({
  fetchRelayBridgeStatus: (...args: unknown[]) =>
    fetchRelayBridgeStatus(...args)
}));
vi.mock("@/helpers/across/api", () => ({
  fetchAcrossStatus: (...args: unknown[]) => fetchAcrossStatus(...args)
}));
vi.mock("@/helpers/gaszip/api", () => ({
  fetchGasZipDeposit: (...args: unknown[]) => fetchGasZipDeposit(...args)
}));

const HASH = `0x${"ab".repeat(32)}`;
const FILL = `0x${"cd".repeat(32)}`;
const NOW = 1_800_000_000_000;
const pair = openingPair(null);
const from = {
  ...bridgeLeg(pair.from, 50_000_000_000_000_000n, 18, 77.9),
  explorer: "https://basescan.org/"
};
const to = {
  ...bridgeLeg(pair.to, 77_850_000_000_000_000_000n, 18, 77.8),
  explorer: "https://explorer.lens.xyz"
};
const transfer: BridgeTransfer = {
  from,
  gasTopUp: null,
  hash: HASH,
  minimum: null,
  owner: "0x1",
  person: null,
  recipient: "0x1",
  seconds: 10,
  sentAt: NOW,
  to,
  tracking: { provider: "relay", requestId: "0xreq" },
  via: "Relay"
};

describe("readBridgeTransferStatus", () => {
  it("asks Relay by request and links both ends", async () => {
    fetchRelayBridgeStatus.mockResolvedValue({
      fillTxHash: FILL,
      requestId: "0xreq",
      state: "DONE"
    });

    expect(await readBridgeTransferStatus(transfer)).toEqual({
      receivingUrl: `https://explorer.lens.xyz/tx/${FILL}`,
      sendingUrl: `https://basescan.org/tx/${HASH}`,
      state: "DONE"
    });
    expect(fetchRelayBridgeStatus).toHaveBeenCalledWith("0xreq");
  });

  it("asks Across by the sending network and transaction", async () => {
    fetchAcrossStatus.mockResolvedValue({ fillTxHash: null, state: "PENDING" });

    expect(
      await readBridgeTransferStatus({
        ...transfer,
        tracking: { originChainId: 8453, provider: "across" }
      })
    ).toEqual({
      receivingUrl: null,
      sendingUrl: `https://basescan.org/tx/${HASH}`,
      state: "PENDING"
    });
    expect(fetchAcrossStatus).toHaveBeenCalledWith({
      originChainId: 8453,
      txHash: HASH
    });
  });

  it("tells a LI.FI refund from a failure", async () => {
    const tracking = {
      bridge: "hop",
      fromChainId: 8453,
      provider: "lifi",
      toChainId: 1
    } as const;

    fetchLifiStatus.mockResolvedValue({
      lifiExplorerLink: null,
      receivingTxLink: null,
      sendingTxLink: null,
      status: "FAILED",
      substatus: "REFUNDED"
    });
    expect(
      (await readBridgeTransferStatus({ ...transfer, tracking }))?.state
    ).toBe("REFUNDED");

    fetchLifiStatus.mockResolvedValue({
      lifiExplorerLink: null,
      receivingTxLink: "https://etherscan.io/tx/1",
      sendingTxLink: "https://basescan.org/tx/2",
      status: "DONE",
      substatus: null
    });
    expect(await readBridgeTransferStatus({ ...transfer, tracking })).toEqual({
      receivingUrl: "https://etherscan.io/tx/1",
      sendingUrl: "https://basescan.org/tx/2",
      state: "DONE"
    });
  });

  it("puts nothing into the page that is not a link", async () => {
    fetchLifiStatus.mockResolvedValue({
      lifiExplorerLink: null,
      receivingTxLink: "javascript:alert(1)",
      sendingTxLink: "data:text/html,1",
      status: "DONE",
      substatus: null
    });

    expect(
      await readBridgeTransferStatus({
        ...transfer,
        tracking: {
          bridge: null,
          fromChainId: 8453,
          provider: "lifi",
          toChainId: 1
        }
      })
    ).toMatchObject({
      receivingUrl: null,
      sendingUrl: `https://basescan.org/tx/${HASH}`
    });
  });

  it("takes silence for no news", async () => {
    fetchRelayBridgeStatus.mockResolvedValue(null);
    expect(await readBridgeTransferStatus(transfer)).toBeNull();

    fetchGasZipDeposit.mockResolvedValue(null);
    expect(
      (
        await readBridgeTransferStatus({
          ...transfer,
          tracking: { provider: "gaszip" }
        })
      )?.state
    ).toBe("PENDING");
  });
});
