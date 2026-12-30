import type {
  GasZipDepositStatus,
  GasZipOutboundTransaction
} from "@/helpers/gaszip/types";

export type GasZipTransferState = "DONE" | "FAILED" | "PENDING" | "REFUNDED";

export interface GasZipTransferStatus {
  depositTxLink: string | null;
  receivingTxLink: string | null;
  state: GasZipTransferState;
}

export type ExplorerBaseUrlResolver = (chainId: number) => string | null;

const explorerTxUrl = (
  resolveExplorer: ExplorerBaseUrlResolver,
  chainId: number,
  hash: string
): string | null => {
  const base = resolveExplorer(chainId);

  return base ? `${base.replace(/\/$/, "")}/tx/${hash}` : null;
};

const hasFailed = (tx: GasZipOutboundTransaction): boolean =>
  tx.cancelled || tx.refund || tx.status === "CANCELLED";

const wasRefunded = (tx: GasZipOutboundTransaction): boolean =>
  tx.refund && !tx.cancelled;

export const resolveGasZipTransferStatus = (
  status: GasZipDepositStatus | null,
  resolveExplorer: ExplorerBaseUrlResolver
): GasZipTransferStatus => {
  if (!status) {
    return {
      depositTxLink: null,
      receivingTxLink: null,
      state: "PENDING"
    };
  }

  const { deposit, txs } = status;
  const depositTxLink = explorerTxUrl(
    resolveExplorer,
    deposit.chain,
    deposit.hash
  );

  if (deposit.status === "CANCELLED") {
    return { depositTxLink, receivingTxLink: null, state: "FAILED" };
  }

  if (txs.some(hasFailed)) {
    const refundedOnly = txs.every(
      (tx) => wasRefunded(tx) || (!hasFailed(tx) && tx.status === "CONFIRMED")
    );

    return {
      depositTxLink,
      receivingTxLink: null,
      state: refundedOnly && txs.some(wasRefunded) ? "REFUNDED" : "FAILED"
    };
  }

  const [firstTx] = txs;
  // A deposit for several networks is done when all of them have theirs, and
  // they are not all listed from the start.
  const isListed = txs.length >= deposit.shorts.length;

  if (firstTx && isListed && txs.every((tx) => tx.status === "CONFIRMED")) {
    return {
      depositTxLink,
      receivingTxLink: explorerTxUrl(
        resolveExplorer,
        firstTx.chain,
        firstTx.hash
      ),
      state: "DONE"
    };
  }

  return { depositTxLink, receivingTxLink: null, state: "PENDING" };
};
