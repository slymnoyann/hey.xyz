import { fetchAcrossStatus } from "@/helpers/across/api";
import {
  type BridgeAsset,
  bridgeChainLogo,
  bridgeTokenLogo
} from "@/helpers/bridge/assets";
import type { BridgeQuote } from "@/helpers/bridge/quotes";
import type {
  BridgeLeg,
  BridgeTracking,
  BridgeTransfer,
  BridgeTransferState
} from "@/helpers/bridge/transferRecord";
import { fetchGasZipDeposit } from "@/helpers/gaszip/api";
import { resolveGasZipTransferStatus } from "@/helpers/gaszip/status";
import { fetchLifiStatus } from "@/helpers/lifi/api";
import { fetchRelayBridgeStatus } from "@/helpers/relay/bridgeApi";

export interface BridgeTransferStatus {
  receivingUrl: string | null;
  sendingUrl: string | null;
  state: BridgeTransferState;
}

export const bridgeLeg = (
  asset: BridgeAsset,
  amount: bigint,
  decimals: number,
  usd: number | null
): BridgeLeg => ({
  amount: amount.toString(),
  chainId: asset.chain.id,
  chainLogo: bridgeChainLogo(asset.chain),
  chainName: asset.chain.name,
  decimals,
  explorer: asset.chain.blockExplorerUrl,
  symbol: asset.token?.symbol ?? "",
  tokenAddress: asset.token?.address ?? "",
  tokenLogo: asset.token ? bridgeTokenLogo(asset.token) : null,
  usd
});

export const bridgeTracking = (quote: BridgeQuote): BridgeTracking => {
  switch (quote.provider) {
    case "across":
      return {
        originChainId: quote.raw.originChainId,
        provider: quote.provider
      };
    case "gaszip":
      return { provider: quote.provider };
    case "relay":
      return {
        provider: quote.provider,
        requestId: quote.raw.requestId,
        ...(quote.raw.steps.at(-1)?.id === "deposit"
          ? { isFilledLater: true }
          : {})
      };
    default:
      return {
        bridge: quote.raw.tool,
        fromChainId: quote.raw.fromChainId,
        provider: quote.provider,
        toChainId: quote.raw.toChainId
      };
  }
};

/** Links from outside go into the page, so they have to be links. */
const webUrl = (url: string | null): string | null =>
  url?.startsWith("https://") ? url : null;

const txUrl = (leg: BridgeLeg, hash: string | null): string | null =>
  leg.explorer && hash ? `${leg.explorer.replace(/\/$/, "")}/tx/${hash}` : null;

/**
 * Where the money is. Null when the provider has nothing to say yet, which is
 * no news: the next question may have an answer.
 */
export const readBridgeTransferStatus = async ({
  from,
  hash,
  to,
  tracking
}: Pick<
  BridgeTransfer,
  "from" | "hash" | "to" | "tracking"
>): Promise<BridgeTransferStatus | null> => {
  const sendingUrl = txUrl(from, hash);

  if (tracking.provider === "gaszip") {
    const { receivingTxLink, state } = resolveGasZipTransferStatus(
      await fetchGasZipDeposit(hash),
      (chainId) => (chainId === to.chainId ? to.explorer : from.explorer)
    );

    return { receivingUrl: receivingTxLink, sendingUrl, state };
  }

  if (tracking.provider === "lifi") {
    const status = await fetchLifiStatus({
      bridge: tracking.bridge,
      fromChain: tracking.fromChainId,
      toChain: tracking.toChainId,
      txHash: hash
    });

    return (
      status && {
        receivingUrl: webUrl(status.receivingTxLink),
        sendingUrl: webUrl(status.sendingTxLink) ?? sendingUrl,
        state:
          status.status === "DONE"
            ? "DONE"
            : status.status === "FAILED"
              ? status.substatus === "REFUNDED"
                ? "REFUNDED"
                : "FAILED"
              : "PENDING"
      }
    );
  }

  const status =
    tracking.provider === "relay"
      ? await fetchRelayBridgeStatus(tracking.requestId)
      : await fetchAcrossStatus({
          originChainId: tracking.originChainId,
          txHash: hash
        });

  return (
    status && {
      receivingUrl: txUrl(to, status.fillTxHash),
      sendingUrl,
      state: status.state
    }
  );
};
