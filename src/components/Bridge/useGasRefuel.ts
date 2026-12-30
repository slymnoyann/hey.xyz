import { useQueries, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import type { Address } from "viem";
import { type BridgeAsset, outlineAsset } from "@/helpers/bridge/assets";
import { toUnits } from "@/helpers/bridge/format";
import { isCutOff } from "@/helpers/bridge/isCutOff";
import { type BridgeQuote, fromGasZipQuote } from "@/helpers/bridge/quotes";
import { bridgeLeg } from "@/helpers/bridge/transfer";
import type { BridgeLeg } from "@/helpers/bridge/transferRecord";
import { fetchGasZipRefuel } from "@/helpers/gaszip/api";
import {
  isGasZipDepositChain,
  isGasZipOutboundChain
} from "@/helpers/gaszip/chains";
import type { GasZipChain } from "@/helpers/gaszip/types";
import { BASE_CHAIN_ID } from "@/helpers/lifi/bridgePage";
import type { LifiChain } from "@/helpers/lifi/types";
import { QUOTE_ONLY_ADDRESS } from "@/helpers/quoteOnlyAddress";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { featuredChainRank } from "./BridgeAssets";

/** Dollars for each network: a coffee's worth of transactions, or a few. */
export const GAS_AMOUNTS_USD = [1, 2, 5, 10] as const;
export type GasAmountUsd = (typeof GAS_AMOUNTS_USD)[number];
export const isGasAmount = (value: number): value is GasAmountUsd =>
  GAS_AMOUNTS_USD.includes(value as GasAmountUsd);

/**
 * What a sum of dollars takes of a coin, to four figures that matter and never
 * less: "0.003771", which someone can read, and not "0.0037700312".
 */
const depositFor = (usd: number, price: number, decimals: number): bigint => {
  const units = usd / price;
  const places = Math.min(
    decimals,
    Math.max(0, 3 - Math.floor(Math.log10(units)))
  );

  return (
    BigInt(Math.ceil(units * 10 ** places - 1e-9)) *
    10n ** BigInt(decimals - places)
  );
};

/** As many as one deposit is split between at the proxy. */
const MAX_TARGETS = 12;
const PICK_PAUSE_MS = 300;
/** A network that was out of coins may have some again after this. */
const OUT_FOR_MS = 60_000;
/** The networks whose balance is worth reading before anyone asks. */
const READ_AHEAD = 8;

export interface GasNetwork {
  /** Of the network's own coin, in dollars; null while it is not known. */
  balanceUsd: number | null;
  chain: LifiChain;
  /** Out of coins at the moment. */
  isOut: boolean;
  isPicked: boolean;
  /** What arrives there, in dollars, once there is a price. */
  receivesUsd: number | null;
}

export interface GasSelection {
  eachUsd: GasAmountUsd;
  targets: number[];
}

/** The networks picked a moment ago, for whoever steps out and back in. */
const KEPT_MS = 10 * 60_000;
let kept: { savedAt: number; selection: GasSelection } | null = null;

export const recallGasSelection = (): GasSelection | null =>
  kept && Date.now() - kept.savedAt < KEPT_MS ? kept.selection : null;

/**
 * Coins for the network fee on several networks from one deposit. Gas.zip splits
 * it evenly, so what is chosen is the networks and how much each of them gets.
 */
const useGasRefuel = ({
  chains,
  gasZipChains,
  initial,
  isLive,
  isOn,
  owner,
  payAsset,
  payPrice,
  recipient
}: {
  chains: LifiChain[];
  gasZipChains: Map<number, GasZipChain> | undefined;
  initial: GasSelection | null;
  /** Someone is looking at the price: keep it fresh. */
  isLive: boolean;
  isOn: boolean;
  owner: Address | null;
  payAsset: BridgeAsset;
  payPrice: number | null;
  recipient: string;
}) => {
  const [targets, setTargets] = useState<number[]>(initial?.targets ?? []);
  const [eachUsd, setEachUsd] = useState<GasAmountUsd>(initial?.eachUsd ?? 2);
  const [outUntil, setOutUntil] = useState<Record<number, number>>({});

  /** Paid with a network's own coin, from one that Gas.zip takes it on. */
  const from = useMemo<BridgeAsset>(() => {
    const chain = isGasZipDepositChain(payAsset.chain.id)
      ? payAsset.chain
      : (chains.find(({ id }) => id === BASE_CHAIN_ID) ??
        outlineAsset(BASE_CHAIN_ID)?.chain ??
        payAsset.chain);

    return { chain, token: chain.nativeToken };
  }, [chains, payAsset.chain]);
  const price =
    gasZipChains?.get(from.chain.id)?.priceUsd ||
    Number(from.token?.priceUSD) ||
    (from.chain.id === payAsset.chain.id ? payPrice : null) ||
    null;

  const networks = useMemo(
    () =>
      chains
        .filter(
          ({ id }) =>
            id !== from.chain.id &&
            isGasZipOutboundChain(id) &&
            gasZipChains?.has(id)
        )
        .sort(
          (left, right) =>
            featuredChainRank(left.id) - featuredChainRank(right.id) ||
            left.name.localeCompare(right.name, "en")
        ),
    [chains, from.chain.id, gasZipChains]
  );
  // Whatever pays is not filled up as well.
  const picked = targets.filter((id) => id !== from.chain.id);
  const asked = useDebouncedValue(picked.join(","), PICK_PAUSE_MS);
  const decimals = from.token?.decimals ?? 18;
  const count = asked === "" ? 0 : asked.split(",").length;
  const depositWei =
    price && count > 0 ? depositFor(eachUsd * count, price, decimals) : null;

  const { data, error, isFetching, isPlaceholderData, refetch } = useQuery({
    enabled: isOn && isLive && depositWei !== null,
    placeholderData: (previous) => previous,
    queryFn: () =>
      fetchGasZipRefuel({
        depositChainId: from.chain.id,
        depositWei: (depositWei ?? 0n).toString(),
        fromAddress: owner ?? QUOTE_ONLY_ADDRESS,
        outboundChainIds: asked.split(",").map(Number),
        toAddress: recipient
      }),
    // The price of the paying coin drifts; the question stays the same.
    queryKey: [
      "bridge",
      "refuel",
      from.chain.id,
      asked,
      eachUsd,
      owner,
      recipient
    ],
    refetchInterval: ({ state }) => {
      const expiresAt = state.data?.refuel?.quote.expiresAt;

      return expiresAt ? Math.max(1000, expiresAt - Date.now()) : false;
    },
    retry: false,
    staleTime: 30_000
  });
  const isCurrent = data !== undefined && !isPlaceholderData;
  const refuel =
    isCurrent && asked === picked.join(",") && count > 0
      ? (data.refuel ?? null)
      : null;

  // Out of coins there: it leaves the selection, and the rest is asked again.
  const failed = isCurrent ? data.failed.join(",") : "";
  useEffect(() => {
    if (failed === "") {
      return;
    }

    const out = failed.split(",").map(Number);

    setOutUntil((current) => ({
      ...current,
      ...Object.fromEntries(out.map((id) => [id, Date.now() + OUT_FOR_MS]))
    }));
    setTargets((current) => current.filter((id) => !out.includes(id)));
  }, [failed]);
  const isOut = (id: number) => (outUntil[id] ?? 0) > Date.now();

  useEffect(() => {
    kept = isOn
      ? { savedAt: Date.now(), selection: { eachUsd, targets } }
      : null;
  }, [eachUsd, isOn, targets]);

  const readIds = [
    ...new Set([
      ...networks.slice(0, READ_AHEAD).map(({ id }) => id),
      ...picked
    ])
  ];
  const balances = useQueries({
    queries: readIds.map((id) => {
      const native = networks.find((chain) => chain.id === id)?.nativeToken;
      const address = native?.address.toLowerCase() ?? "";

      return {
        enabled: isOn && owner !== null && address !== "",
        queryFn: async () => {
          const { readTokenBalance } = await import(
            "@/helpers/bridge/readTokenBalance"
          );

          return readTokenBalance({
            account: owner as Address,
            chainId: id,
            tokenAddress: address as Address
          });
        },
        queryKey: ["bridge", "balance", owner, id, address],
        retry: 1,
        staleTime: 60_000
      };
    })
  });
  const balanceUsdOf = (chain: LifiChain): number | null => {
    const balance = balances[readIds.indexOf(chain.id)]?.data;
    const worth = gasZipChains?.get(chain.id)?.priceUsd;

    return balance === undefined || !worth
      ? null
      : toUnits(balance, chain.nativeToken?.decimals ?? 18) * worth;
  };

  const legs = useMemo<BridgeLeg[]>(
    () =>
      (refuel?.legs ?? []).flatMap(({ chainId, expectedWei, usd }) => {
        const chain = networks.find(({ id }) => id === chainId);

        return chain
          ? [
              bridgeLeg(
                { chain, token: chain.nativeToken },
                BigInt(expectedWei),
                chain.nativeToken?.decimals ?? 18,
                usd
              )
            ]
          : [];
      }),
    [networks, refuel?.legs]
  );
  const quote = useMemo<BridgeQuote | null>(
    () =>
      refuel && legs.length === refuel.legs.length
        ? fromGasZipQuote(refuel.quote, {
            decimals: legs[0].decimals,
            paidPriceUsd: price,
            priceUsd: null
          })
        : null,
    [legs, price, refuel]
  );
  const paidUsd =
    price !== null && picked.length > 0 ? eachUsd * picked.length : null;
  const receivedUsd = refuel?.quote.usd ?? null;
  /** Asked, answered, and nobody can do it; or no answer came at all. */
  const hasNoRoute =
    count > 0 &&
    asked === picked.join(",") &&
    !isFetching &&
    refuel === null &&
    (error !== null || (isCurrent && failed === ""));

  return {
    clear: () => setTargets([]),
    count: picked.length,
    eachUsd,
    from,
    hasNoRoute,
    isCutOff: isCutOff(error),
    isWaiting:
      picked.length > 0 && !hasNoRoute && (refuel === null || isFetching),
    legs,
    networks: networks.map<GasNetwork>((chain) => ({
      balanceUsd: balanceUsdOf(chain),
      chain,
      isOut: isOut(chain.id),
      isPicked: picked.includes(chain.id),
      receivesUsd: legs.find(({ chainId }) => chainId === chain.id)?.usd ?? null
    })),
    paidUsd,
    /** Smallest units of what is paid, also before there is an answer. */
    payRaw:
      quote?.payRaw ??
      (price && paidUsd !== null ? depositFor(paidUsd, price, decimals) : null),
    price,
    quote,
    receivedUsd,
    refresh: () => void refetch(),
    restore: (selection: GasSelection) => {
      setEachUsd(selection.eachUsd);
      setTargets(selection.targets.slice(0, MAX_TARGETS));
    },
    selection: { eachUsd, targets: picked } satisfies GasSelection,
    setEachUsd,
    toggle: (id: number) =>
      setTargets((current) =>
        current.includes(id)
          ? current.filter((other) => other !== id)
          : current.length < MAX_TARGETS
            ? [...current, id]
            : current
      )
  };
};

export default useGasRefuel;
