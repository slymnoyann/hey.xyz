import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { useQuery } from "@tanstack/react-query";
import {
  type ReactNode,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import type { Address } from "viem";
import Button from "@/components/Shared/UI/Button";
import Input from "@/components/Shared/UI/Input";
import Modal from "@/components/Shared/UI/Modal";
import {
  type AssetRow,
  assetRows,
  browseRows,
  calledKey,
  heldRows,
  isDoubtful,
  networksNamed,
  rowKey,
  searchRows,
  sharedNames,
  UNLISTED_PLACE
} from "@/helpers/bridge/assetRows";
import type { BridgeAsset, BridgeSide } from "@/helpers/bridge/assets";
import { isAddress } from "@/helpers/bridge/contact";
import { findToken } from "@/helpers/bridge/findToken";
import { networksInUse } from "@/helpers/bridge/walletHoldings";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatUsdLabel } from "@/helpers/lifi/amount";
import type { LifiChain, LifiToken } from "@/helpers/lifi/types";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import useLoadMoreOnIntersect from "@/hooks/useLoadMoreOnIntersect";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import AssetRowButton, { AssetRowsSkeleton } from "./AssetRowButton";
import {
  FEATURED_CHAIN_IDS,
  featuredChainRank,
  TokenOnNetwork
} from "./BridgeAssets";
import { NetworkList, NetworkRail } from "./PickerNetworks";
import { movePickerFocus } from "./pickerRow";
import TokenWarning from "./TokenWarning";
import useTokenLists from "./useTokenLists";
import useWalletHoldings from "./useWalletHoldings";

const ROWS_AT_A_TIME = 60;
/** Less than this is what a fee has left over. */
const DUST_USD = 1;
/** Where an address is looked for when no network was picked. */
const LOOKUP_NETWORKS = 6;
/** Further than this down a search, balances are of no use. */
const COUNTED_HITS = 12;
/** What a search on one network shows of the others. */
const ELSEWHERE_ROWS = 6;
/** Long enough for the next letter to come. */
const TYPING_MS = 220;

const RowsTitle = ({
  children,
  value
}: {
  children: ReactNode;
  value?: ReactNode;
}) => (
  <div className="flex h-9 items-center justify-between gap-3 px-3 font-semibold text-text-secondary text-xs">
    <h3>{children}</h3>
    {value}
  </div>
);

interface AssetPickerProps {
  account: Address | null;
  /** What this side holds now. */
  asset: BridgeAsset;
  chains: LifiChain[];
  hideBalances: boolean;
  hideDust: boolean;
  /** Only the networks' own coins, which pay for gas elsewhere. */
  isCoinOnly?: boolean;
  /** The networks did not come, and are not on their way either. */
  isDown: boolean;
  lifiChainIds: ReadonlySet<number>;
  onClose: () => void;
  onPick: (asset: BridgeAsset) => void;
  onRetry: () => void;
  onTogglePin: (chainId: number) => void;
  pinnedIds: number[];
  /** What was lately received, to be received again. */
  recent: BridgeAsset[];
  side: BridgeSide;
}

const AssetPicker = ({
  account,
  asset,
  chains,
  hideBalances,
  hideDust,
  isCoinOnly = false,
  isDown,
  lifiChainIds,
  onClose,
  onPick,
  onRetry,
  onTogglePin,
  pinnedIds,
  recent,
  side
}: AssetPickerProps) => {
  const { locale, t } = useLocale();
  // On a phone the networks are a step of their own; wider, a column beside.
  const [step, setStep] = useState<"networks" | "tokens">("tokens");
  /**
   * The network that is looked at, or null for all of them: what to send is
   * chosen from what the wallet holds, wherever that is.
   */
  const [chainId, setChainId] = useState<number | null>(
    isCoinOnly || (side === "from" && account !== null) ? null : asset.chain.id
  );
  const [query, setQuery] = useState("");
  const [limits, setLimits] = useState({ key: "", rows: ROWS_AT_A_TIME });
  /** Picked, but nobody vouches for it. */
  const [doubtful, setDoubtful] = useState<AssetRow | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const typed = useDeferredValue(query).trim().toLowerCase();
  const settled = useDebouncedValue(typed, TYPING_MS);

  const isByAddress = isAddress(typed);
  const search = useMemo(() => {
    // An address is that of one token, wherever it is.
    if (chainId !== null || isAddress(settled)) {
      return { chainId: isAddress(settled) ? null : chainId, text: settled };
    }

    const { chainId: named, rest } = networksNamed(chains, settled);

    return { chainId: named, text: rest };
  }, [chainId, chains, settled]);
  const [heldOn, setHeldOn] = useState<number[]>([]);
  const { found, isFinding, isListed, isLoading, seen, tokensOf } =
    useTokenLists({
      account,
      chainId,
      chains,
      heldOn,
      isCoinOnly,
      lifiChainIds,
      search
    });

  const { featuredCount, networkRank } = useMemo(() => {
    const featured = [...new Set([...pinnedIds, ...FEATURED_CHAIN_IDS])];
    const order = [...new Set([...featured, ...chains.map(({ id }) => id)])];
    const ranks = new Map(order.map((id, index) => [id, index]));

    return {
      featuredCount: featured.length,
      networkRank: (id: number) => ranks.get(id) ?? order.length
    };
  }, [chains, pinnedIds]);

  /** What a search found and the lists do not have, to be counted as well. */
  const [hits, setHits] = useState<Record<number, LifiToken[]>>({});

  const questions = useMemo(
    () =>
      account
        ? chains
            .toSorted(
              (left, right) => networkRank(left.id) - networkRank(right.id)
            )
            .map(({ id }) => ({
              chainId: id,
              tokens: isListed(id)
                ? [...tokensOf(id), ...(seen?.[id] ?? []), ...(hits[id] ?? [])]
                : []
            }))
        : [],
    [account, chains, hits, isCoinOnly, isListed, networkRank, seen, tokensOf]
  );
  const { isCounted, isCounting, networks } = useWalletHoldings({
    account,
    chainId,
    isReady: !isLoading,
    questions
  });

  const everywhere = useMemo(
    () =>
      assetRows({
        chains,
        found,
        holdings: networks,
        isFoundByAddress: isByAddress,
        tokensOf
      }),
    [chains, found, isByAddress, networks, tokensOf]
  );
  const { elsewhere, held, hiddenCount, others } = useMemo(() => {
    const here =
      chainId === null
        ? everywhere
        : everywhere.filter(({ chain }) => chain.id === chainId);

    if (typed) {
      return {
        elsewhere:
          chainId === null
            ? []
            : searchRows(
                everywhere.filter(({ chain }) => chain.id !== chainId),
                typed,
                networkRank
              ),
        held: [],
        hiddenCount: 0,
        others: searchRows(here, typed, networkRank)
      };
    }

    const all = heldRows(here).filter(
      ({ token }) => !isCoinOnly || tokensOf(token.chainId).includes(token)
    );
    const shown = hideDust
      ? all.filter(({ holding }) => (holding?.valueUsd ?? 0) >= DUST_USD)
      : all;

    return {
      elsewhere: [],
      held: shown,
      hiddenCount: all.length - shown.length,
      others: browseRows(here, networkRank, featuredCount)
    };
  }, [
    chainId,
    everywhere,
    featuredCount,
    hideDust,
    isCoinOnly,
    networkRank,
    tokensOf,
    typed
  ]);

  // What came up in a search and is on no list has not been counted yet.
  const newHits = typed
    ? others
        .slice(0, COUNTED_HITS)
        .filter(({ holding, place }) => !holding && place >= UNLISTED_PLACE)
    : [];
  const hitsKey = newHits.map(rowKey).join();
  const newHitsRef = useRef(newHits);
  newHitsRef.current = newHits;
  useEffect(() => {
    if (hitsKey) {
      const byNetwork: Record<number, LifiToken[]> = {};

      for (const { chain, token } of newHitsRef.current) {
        byNetwork[chain.id] = [...(byNetwork[chain.id] ?? []), token];
      }

      setHits(byNetwork);
    }
  }, [hitsKey]);

  // A contract nobody lists is read itself.
  const isUnlisted =
    !(isCoinOnly || isFinding) &&
    settled === typed &&
    isByAddress &&
    others.length + elsewhere.length === 0;
  const lookupIds =
    chainId === null
      ? FEATURED_CHAIN_IDS.filter((id) => lifiChainIds.has(id)).slice(
          0,
          LOOKUP_NETWORKS
        )
      : [chainId];
  const { data: contracts, isLoading: isLookingUp } = useQuery({
    enabled: isUnlisted,
    queryFn: async () =>
      (
        await Promise.all(
          lookupIds.map(async (id) => ({
            chain: chains.find((item) => item.id === id),
            token: await findToken(id, typed)
          }))
        )
      ).flatMap(({ chain, token }): AssetRow[] =>
        chain && token
          ? [{ chain, holding: null, place: UNLISTED_PLACE, token }]
          : []
      ),
    queryKey: ["bridge", "token", typed, lookupIds.join(",")],
    staleTime: 10 * 60_000
  });
  const isSearching =
    typed !== "" && (settled !== typed || isFinding || isLookingUp);

  const listKey = `${chainId ?? "all"}|${typed}`;
  const limit = limits.key === listKey ? limits.rows : ROWS_AT_A_TIME;
  const isEndReached = held.length + others.length <= limit;
  const loadMoreRef = useLoadMoreOnIntersect(
    () => setLimits({ key: listKey, rows: limit + ROWS_AT_A_TIME }),
    { disabled: isEndReached, rootMargin: "400px" }
  );
  const shownHeld = held.slice(0, limit);
  const shownOthers = others.slice(0, Math.max(0, limit - held.length));
  const namesakes = sharedNames([...shownHeld, ...shownOthers]);

  // Another list starts at its own top.
  useLayoutEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [listKey]);

  // With a keyboard at hand the first thing anyone does is type.
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) {
      return;
    }

    const frame = requestAnimationFrame(() =>
      searchRef.current?.focus({ preventScroll: true })
    );

    return () => cancelAnimationFrame(frame);
  }, []);

  const worth = useMemo(() => {
    const byNetwork = new Map<number, number>();
    let total = 0;

    for (const { chain, holding } of everywhere) {
      if (holding?.valueUsd) {
        total += holding.valueUsd;
        byNetwork.set(
          chain.id,
          (byNetwork.get(chain.id) ?? 0) + holding.valueUsd
        );
      }
    }

    return { byNetwork, total };
  }, [everywhere]);
  // Networks with money on them come first, in the order that was found when
  // they were first counted: none of them moves under a finger later on.
  const [firstWorth, setFirstWorth] = useState<typeof worth | null>(null);
  useEffect(() => {
    if (isCounted && !firstWorth) {
      setFirstWorth(worth);
      setHeldOn(networksInUse(networks));
    }
  }, [firstWorth, isCounted, networks, worth]);
  const orderedChains = useMemo(() => {
    const { byNetwork } = firstWorth ?? worth;
    const worthRank = (id: number) =>
      (byNetwork.get(id) ?? 0) >= DUST_USD ? (byNetwork.get(id) ?? 0) : 0;

    return chains.toSorted(
      (left, right) =>
        Number(pinnedIds.includes(right.id)) -
          Number(pinnedIds.includes(left.id)) ||
        worthRank(right.id) - worthRank(left.id) ||
        featuredChainRank(left.id) - featuredChainRank(right.id) ||
        left.name.localeCompare(right.name, "en")
    );
  }, [chains, firstWorth, pinnedIds, worth]);

  const selectNetwork = (id: number | null) => {
    hapticSelection();
    setChainId(id);
    setStep("tokens");
    setQuery("");
  };

  const pick = (row: AssetRow) => {
    hapticSelection();

    if (
      row.token.trust === "flagged" ||
      (isDoubtful(row) && row.holding === null)
    ) {
      setDoubtful(row);
      return;
    }

    onPick({ chain: row.chain, token: row.token });
  };

  const rowButton = (row: AssetRow, isNamingNetwork = chainId === null) => (
    <AssetRowButton
      isHidden={hideBalances}
      isNamesake={namesakes.has(calledKey(row))}
      isNamingNetwork={isNamingNetwork}
      isOld={networks.get(row.chain.id)?.readAt === null}
      isSelected={
        row.chain.id === asset.chain.id &&
        row.token.address.toLowerCase() === asset.token?.address.toLowerCase()
      }
      key={rowKey(row)}
      onPick={pick}
      row={row}
    />
  );

  if (doubtful) {
    return (
      <Modal
        onClose={onClose}
        show
        size="md"
        title={t(
          doubtful.token.trust === "flagged"
            ? "lifi.tokenFlaggedTitle"
            : "lifi.tokenUnverifiedTitle"
        )}
      >
        <TokenWarning
          chain={doubtful.chain}
          onBack={() => setDoubtful(null)}
          onUse={() => onPick({ chain: doubtful.chain, token: doubtful.token })}
          token={doubtful.token}
        />
      </Modal>
    );
  }

  const totalLabel =
    hideBalances || worth.total === 0
      ? null
      : formatUsdLabel(
          chainId === null ? worth.total : (worth.byNetwork.get(chainId) ?? 0),
          locale
        );
  const looked = isUnlisted ? (contracts ?? []) : [];
  // Lens has the one coin, and nobody knows of another there.
  const hasMoreToFind = chainId === null || lifiChainIds.has(chainId);
  const isWalletAwaited = account !== null && !typed && held.length === 0;

  return (
    <Modal
      onClose={onClose}
      show
      size="md"
      title={
        step === "networks"
          ? t("lifi.selectChain")
          : side === "from"
            ? t("lifi.exchangeFrom")
            : t("lifi.exchangeTo")
      }
    >
      {/* One height for every list, that of a full sheet less its title: a
          network with a single coin must not shrink it under the finger. */}
      <div className="min-h-[calc(92dvh-74px)] sm:grid sm:h-[min(70dvh,34rem)] sm:min-h-0 sm:grid-cols-[15rem_minmax(0,1fr)]">
        <div
          className={cn(
            "flex-col sm:flex sm:min-h-0 sm:border-border-subtle sm:border-r",
            step === "networks" ? "flex" : "hidden"
          )}
          onKeyDown={movePickerFocus}
          role="presentation"
        >
          <NetworkList
            chainId={chainId}
            chains={orderedChains}
            onBack={() => setStep("tokens")}
            onSelect={selectNetwork}
            onTogglePin={onTogglePin}
            pinnedIds={pinnedIds}
            total={hideBalances ? undefined : worth.total}
            worthOf={(id) =>
              hideBalances ? undefined : worth.byNetwork.get(id)
            }
          />
        </div>

        <div
          className={cn(
            "min-w-0 flex-col sm:flex sm:min-h-0",
            step === "tokens" ? "flex" : "hidden"
          )}
          onKeyDown={movePickerFocus}
          role="presentation"
        >
          <div className="sticky top-0 z-local flex shrink-0 flex-col gap-3 bg-surface-float-modal p-4 pb-2 sm:static sm:p-3 sm:pb-2">
            <Input
              aria-label={t("lifi.search")}
              autoComplete="off"
              data-stop
              iconLeft={<MagnifyingGlassIcon aria-hidden />}
              iconRight={
                query ? (
                  <button
                    aria-label={t("common.accessibility.clearSearch")}
                    className={cn(
                      "relative flex rounded-full before:absolute before:-inset-3 before:content-['']",
                      FOCUS_RING_CLASS
                    )}
                    onClick={() => {
                      setQuery("");
                      searchRef.current?.focus();
                    }}
                    type="button"
                  >
                    <XMarkIcon aria-hidden />
                  </button>
                ) : null
              }
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                const first = others[0] ?? looked[0] ?? elsewhere[0];

                if (event.key === "Enter" && typed && first) {
                  event.preventDefault();
                  pick(first);
                }
              }}
              placeholder={t("lifi.searchTokenPlaceholder")}
              ref={searchRef}
              spellCheck={false}
              type="search"
              value={query}
            />
            <div className="sm:hidden">
              <NetworkRail
                chainId={chainId}
                chains={orderedChains}
                onMore={() => setStep("networks")}
                onSelect={selectNetwork}
              />
            </div>
          </div>

          <div
            className="flex-1 px-1 pb-3 sm:overflow-y-auto sm:px-2"
            ref={listRef}
          >
            {isDown ? (
              <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
                <p className="max-w-xs text-balance text-sm text-text-secondary">
                  {t("lifi.networksFailed")}
                </p>
                <Button onClick={onRetry} outline size="sm">
                  {t("lifi.tryAgain")}
                </Button>
              </div>
            ) : typed ? (
              <>
                {shownOthers.map((row) => rowButton(row))}
                {looked.map((row) => rowButton(row))}
                {isSearching ? (
                  <AssetRowsSkeleton length={others.length > 0 ? 1 : 4} />
                ) : others.length + looked.length === 0 ? (
                  <p className="text-balance px-4 py-8 text-center text-sm text-text-secondary">
                    {isUnlisted
                      ? t("lifi.unknownToken")
                      : t("lifi.emptySearch")}
                  </p>
                ) : null}
                {elsewhere.length > 0 ? (
                  <>
                    <RowsTitle>{t("lifi.elsewhere")}</RowsTitle>
                    {elsewhere
                      .slice(0, ELSEWHERE_ROWS)
                      .map((row) => rowButton(row, true))}
                  </>
                ) : null}
                {chainId === null || isByAddress ? null : (
                  <div className="flex justify-center px-4 py-3">
                    <Button onClick={() => setChainId(null)} outline size="sm">
                      {t("lifi.searchEverywhere")}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <>
                {recent.length > 0 ? (
                  <>
                    <RowsTitle>{t("lifi.recentlyUsed")}</RowsTitle>
                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-2">
                      {recent.map(({ chain, token }) =>
                        token ? (
                          <button
                            className={cn(
                              "flex h-11 shrink-0 items-center gap-2.5 rounded-full pr-3.5 pl-1.5 font-semibold text-sm text-text-primary ring-1 ring-border-subtle ring-inset transition-[background-color] duration-150 ease-standard hover:bg-surface-hover",
                              FOCUS_RING_CLASS
                            )}
                            key={`${chain.id}:${token.address}`}
                            onClick={() => {
                              hapticSelection();
                              onPick({ chain, token });
                            }}
                            type="button"
                          >
                            <TokenOnNetwork
                              badgeClassName="ring-surface-float-modal"
                              chain={chain}
                              token={token}
                            />
                            {token.symbol}
                          </button>
                        ) : null
                      )}
                    </div>
                  </>
                ) : null}
                {isWalletAwaited && !isCounted ? (
                  <>
                    <RowsTitle>{t("lifi.inYourWallet")}</RowsTitle>
                    <AssetRowsSkeleton length={3} />
                  </>
                ) : held.length > 0 ? (
                  <>
                    <RowsTitle
                      value={
                        totalLabel ? (
                          <span
                            aria-busy={isCounting || undefined}
                            className="tabular-nums transition-opacity duration-200 ease-standard aria-busy:opacity-60"
                          >
                            {totalLabel}
                          </span>
                        ) : null
                      }
                    >
                      {t("lifi.inYourWallet")}
                    </RowsTitle>
                    {shownHeld.map((row) => rowButton(row))}
                  </>
                ) : null}
                {hiddenCount > 0 ? (
                  <p className="px-3 py-2 text-text-secondary text-xs">
                    {formatTranslation(t("lifi.dustHidden"), {
                      count: hiddenCount
                    })}
                  </p>
                ) : null}
                {shownOthers.length > 1 ? (
                  <RowsTitle>{t("lifi.mostTraded")}</RowsTitle>
                ) : null}
                {isLoading ? (
                  <AssetRowsSkeleton length={6} />
                ) : (
                  shownOthers.map((row) => rowButton(row))
                )}
                {isEndReached && !isCoinOnly && hasMoreToFind ? (
                  <p className="text-balance px-4 py-6 text-center text-text-secondary text-xs">
                    {t("lifi.notListed")}
                  </p>
                ) : null}
              </>
            )}
            {isEndReached ? null : (
              <div aria-hidden className="h-px" ref={loadMoreRef} />
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default AssetPicker;
