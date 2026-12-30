import { SITE_URL } from "@/data/constants";
import type { AmountEntry } from "@/helpers/bridge/amountEntry";
import {
  type BridgeAsset,
  type BridgePair,
  type BridgeSide,
  knownToken,
  outlineAsset
} from "@/helpers/bridge/assets";
import { isAddress } from "@/helpers/bridge/contact";
import { BASE_CHAIN_ID, BRIDGE_NETWORKS } from "@/helpers/lifi/bridgePage";
import { isLifiNativeToken } from "@/helpers/lifi/types";

/**
 * A form someone else filled in: `/bridge/arbitrum?from=base&send=0x…&amount=50`.
 *
 * Networks go by the names in our own addresses and coins by their contract: a
 * symbol is anybody's to use, and a link must not be able to pass off one coin
 * as another. A side without a coin means the network's own.
 */
export interface BridgeLink {
  amount: Pick<AmountEntry, "side" | "text" | "unit"> | null;
  /** Coins for the fee on several networks: which, and how much for each. */
  gas: { eachUsd: number; targets: number[] } | null;
  /** The two sides, as far as they are known without any list. */
  pair: BridgePair;
  recipient: string | null;
  /** Contracts that still have to be looked up. */
  wanted: Partial<Record<BridgeSide, string>>;
}

const AMOUNT_PATTERN = /^\d{1,15}(?:\.\d{1,18})?$/;

const PARAMS = [
  "amount",
  "from",
  "gas",
  "get",
  "in",
  "recipient",
  "send",
  "side",
  "to"
] as const;

const chainIdOf = (name: string | null): number | null =>
  name === null
    ? null
    : (BRIDGE_NETWORKS.find(
        ({ chainId, slug }) =>
          slug === name.toLowerCase() || String(chainId) === name
      )?.chainId ?? null);

const readSide = (
  current: BridgeAsset,
  chainId: number | null,
  contract: string | null
): { asset: BridgeAsset; wanted?: string } => {
  const asset =
    (chainId === null || chainId === current.chain.id
      ? null
      : outlineAsset(chainId)) ?? current;

  if (contract === null || !isAddress(contract)) {
    return { asset };
  }

  if (isLifiNativeToken(contract)) {
    return { asset: { chain: asset.chain, token: asset.chain.nativeToken } };
  }

  const token = knownToken(asset.chain.id, contract);

  return token
    ? { asset: { chain: asset.chain, token } }
    : { asset: { chain: asset.chain, token: null }, wanted: contract };
};

/** What a link asks for, on top of what its page opens with. */
export const readBridgeLink = (
  params: URLSearchParams,
  opening: BridgePair
): BridgeLink | null => {
  if (!PARAMS.some((name) => params.has(name))) {
    return null;
  }

  const from = readSide(
    opening.from,
    chainIdOf(params.get("from")),
    params.get("send")
  );
  const to = readSide(
    opening.to,
    chainIdOf(params.get("to")),
    params.get("get")
  );
  const amount = params.get("amount")?.trim() ?? "";
  const recipient = params.get("recipient")?.trim() ?? "";
  const targets = (params.get("gas") ?? "")
    .split(",")
    .flatMap((name) => chainIdOf(name) ?? []);

  return {
    amount:
      AMOUNT_PATTERN.test(amount) && Number(amount) > 0
        ? {
            side: params.get("side") === "get" ? "to" : "from",
            text: amount,
            unit: params.get("in") === "usd" ? "usd" : "coin"
          }
        : null,
    gas: params.has("gas")
      ? { eachUsd: Number(amount), targets: [...new Set(targets)] }
      : null,
    pair: { from: from.asset, to: to.asset },
    recipient: isAddress(recipient) ? recipient : null,
    wanted: {
      ...(from.wanted ? { from: from.wanted } : {}),
      ...(to.wanted ? { to: to.wanted } : {})
    }
  };
};

/** The address without what a link had filled in. */
export const withoutBridgeLink = (params: URLSearchParams): URLSearchParams => {
  const rest = new URLSearchParams(params);

  for (const name of PARAMS) {
    rest.delete(name);
  }

  return rest;
};

const networkName = (chainId: number): string =>
  BRIDGE_NETWORKS.find((network) => network.chainId === chainId)?.slug ??
  String(chainId);

const contractOf = ({ token }: BridgeAsset): string | null =>
  token && !isLifiNativeToken(token.address) ? token.address : null;

/** The form as it stands, for someone else to open. */
export const buildBridgeLink = ({
  entry,
  pair: { from, to },
  recipient = null
}: {
  entry: AmountEntry;
  pair: BridgePair;
  recipient?: string | null;
}): string => {
  const params = new URLSearchParams({ from: networkName(from.chain.id) });
  const page = BRIDGE_NETWORKS.find(({ chainId }) => chainId === to.chain.id);
  const [send, get] = [contractOf(from), contractOf(to)];

  if (!page) {
    params.set("to", networkName(to.chain.id));
  }

  if (send) {
    params.set("send", send);
  }

  // A network's page opens with its own coin, but Base's with USDC.
  if (get) {
    params.set("get", get);
  } else if (to.token && to.chain.id === BASE_CHAIN_ID) {
    params.set("get", to.token.address);
  }

  if (Number(entry.text) > 0) {
    params.set("amount", entry.text);

    if (entry.unit === "usd") {
      params.set("in", "usd");
    }

    if (entry.side === "to") {
      params.set("side", "get");
    }
  }

  if (recipient) {
    params.set("recipient", recipient);
  }

  return `${SITE_URL}/bridge${page ? `/${page.slug}` : ""}?${params}`;
};

/** The networks to fill up, for someone else to open. */
export const buildGasLink = ({
  eachUsd,
  from,
  targets
}: {
  eachUsd: number;
  from: BridgeAsset;
  targets: number[];
}): string =>
  `${SITE_URL}/bridge?${new URLSearchParams({
    amount: String(eachUsd),
    from: networkName(from.chain.id),
    gas: targets.map(networkName).join(",")
  })}`;
