import { describe, expect, it } from "vitest";
import {
  type ExplorerBaseUrlResolver,
  resolveGasZipTransferStatus
} from "@/helpers/gaszip/status";
import type { GasZipDepositStatus } from "@/helpers/gaszip/types";

const DEPOSIT_HASH = `0x${"a".repeat(64)}`;
const OUTBOUND_HASH = `0x${"b".repeat(64)}`;

const resolveExplorer: ExplorerBaseUrlResolver = (chainId) => {
  if (chainId === 8453) {
    return "https://basescan.org";
  }

  if (chainId === 42161) {
    return "https://arbiscan.io/";
  }

  return null;
};

const buildStatus = (
  overrides: Partial<GasZipDepositStatus["deposit"]> = {},
  txs: Partial<GasZipDepositStatus["txs"][number]>[] = []
): GasZipDepositStatus => ({
  deposit: {
    block: 1,
    chain: 8453,
    hash: DEPOSIT_HASH,
    log: 0,
    sender: "0x1004000000000000000000000000000000000004",
    shorts: [57],
    status: "CONFIRMED",
    time: 1,
    to: "0x1004000000000000000000000000000000000004",
    usd: 1,
    value: "1000000000000000",
    ...overrides
  },
  txs: txs.map((tx) => ({
    cancelled: false,
    chain: 42161,
    hash: OUTBOUND_HASH,
    nonce: 1,
    refund: false,
    signer: "0x1004000000000000000000000000000000000004",
    status: "PENDING",
    time: 2,
    to: "0x1004000000000000000000000000000000000004",
    usd: 1,
    value: 1,
    ...tx
  }))
});

describe("resolveGasZipTransferStatus", () => {
  it("stays pending while the deposit is unknown", () => {
    expect(resolveGasZipTransferStatus(null, resolveExplorer)).toEqual({
      depositTxLink: null,
      receivingTxLink: null,
      state: "PENDING"
    });
  });

  it("stays pending until every outbound transaction confirms", () => {
    const resolved = resolveGasZipTransferStatus(
      buildStatus(),
      resolveExplorer
    );

    expect(resolved.state).toBe("PENDING");
    expect(resolved.depositTxLink).toBe(
      `https://basescan.org/tx/${DEPOSIT_HASH}`
    );
  });

  it("completes when every outbound transaction confirms", () => {
    const resolved = resolveGasZipTransferStatus(
      buildStatus({}, [{ status: "CONFIRMED" }]),
      resolveExplorer
    );

    expect(resolved.state).toBe("DONE");
    expect(resolved.receivingTxLink).toBe(
      `https://arbiscan.io/tx/${OUTBOUND_HASH}`
    );
  });

  it("reports a refund separately from a failure", () => {
    const resolved = resolveGasZipTransferStatus(
      buildStatus({}, [{ refund: true, status: "CONFIRMED" }]),
      resolveExplorer
    );

    expect(resolved.state).toBe("REFUNDED");
  });

  it("fails on a cancelled outbound transaction", () => {
    const resolved = resolveGasZipTransferStatus(
      buildStatus({}, [{ cancelled: true, status: "CANCELLED" }]),
      resolveExplorer
    );

    expect(resolved.state).toBe("FAILED");
  });

  it("fails when the deposit was cancelled", () => {
    expect(
      resolveGasZipTransferStatus(
        buildStatus({ status: "CANCELLED" }),
        resolveExplorer
      ).state
    ).toBe("FAILED");
  });

  it("omits links for chains without an explorer", () => {
    const resolved = resolveGasZipTransferStatus(
      buildStatus({ chain: 999_999 }, [
        { chain: 999_999, status: "CONFIRMED" }
      ]),
      resolveExplorer
    );

    expect(resolved.state).toBe("DONE");
    expect(resolved.depositTxLink).toBeNull();
    expect(resolved.receivingTxLink).toBeNull();
  });

  it("waits for every network a deposit was split between", () => {
    const three = { shorts: [57, 55, 442] };
    const done = { status: "CONFIRMED" } as const;

    expect(
      resolveGasZipTransferStatus(
        buildStatus(three, [done, { ...done, chain: 10 }]),
        resolveExplorer
      ).state
    ).toBe("PENDING");
    expect(
      resolveGasZipTransferStatus(
        buildStatus(three, [
          done,
          { ...done, chain: 10 },
          { ...done, chain: 232 }
        ]),
        resolveExplorer
      ).state
    ).toBe("DONE");
  });
});
