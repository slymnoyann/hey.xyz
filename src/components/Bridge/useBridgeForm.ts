import { useEffect, useMemo, useRef, useState } from "react";
import {
  type AmountCoin,
  type AmountEntry,
  type AmountUnit,
  enterAmount,
  enterCoins,
  moveAmount,
  NO_AMOUNT
} from "@/helpers/bridge/amountEntry";
import {
  type BridgeAsset,
  type BridgePair,
  type BridgeSide,
  freshAsset,
  isSameCoin,
  openingPair,
  pageDestination,
  pickAsset,
  startingToken
} from "@/helpers/bridge/assets";
import type { BridgeContact } from "@/helpers/bridge/contact";
import { priceOf } from "@/helpers/bridge/cost";
import { findToken } from "@/helpers/bridge/findToken";
import type { BridgeLink } from "@/helpers/bridge/link";
import { findBridgeNetwork } from "@/helpers/lifi/bridgePage";
import useBridgeLists from "./useBridgeLists";

const SIDES: readonly BridgeSide[] = ["from", "to"];

export const otherSide = (side: BridgeSide): BridgeSide =>
  side === "from" ? "to" : "from";

/**
 * What was being filled in, for whoever steps out of the page and back in: the
 * way back from a look at the wallet page is not a new start.
 */
const KEPT_FORM_MS = 10 * 60_000;
let keptForm: {
  contact: BridgeContact | null;
  entry: AmountEntry;
  networkSlug: string | null;
  pair: BridgePair;
  savedAt: number;
} | null = null;

const recallForm = (networkSlug: string | null) =>
  keptForm?.networkSlug === networkSlug &&
  Date.now() - keptForm.savedAt < KEPT_FORM_MS
    ? keptForm
    : null;

/** Whom a transfer goes to is chosen for the one form it was chosen on. */
export const recallContact = (
  networkSlug: string | null
): BridgeContact | null => recallForm(networkSlug)?.contact ?? null;

/**
 * The pair of coins and the one amount that was typed, together with the lists
 * that give them their names and prices.
 */
const useBridgeForm = ({
  contact,
  isSent,
  link,
  needsBaseEth,
  networkSlug,
  onUnitChange,
  preferredUnit
}: {
  contact: BridgeContact | null;
  /** What has been sent is not a form to come back to. */
  isSent: boolean;
  link: BridgeLink | null;
  /** Opened from a trade that lacks ETH for its fee. */
  needsBaseEth: boolean;
  networkSlug: string | null;
  onUnitChange: (unit: AmountUnit) => void;
  preferredUnit: AmountUnit;
}) => {
  const [pair, setPair] = useState<BridgePair>(
    () =>
      link?.pair ??
      (needsBaseEth ? null : recallForm(networkSlug)?.pair) ??
      openingPair(networkSlug, needsBaseEth)
  );
  const [entry, setEntry] = useState<AmountEntry>(() =>
    link?.amount
      ? enterAmount(link.amount, { decimals: 18, priceUsd: null })
      : link
        ? NO_AMOUNT
        : (recallForm(networkSlug)?.entry ?? NO_AMOUNT)
  );
  /** Contracts a link named that still have to be looked up. */
  const [wanted, setWanted] = useState(link?.wanted ?? {});

  const lists = useBridgeLists([pair.from, pair.to], entry.text !== "");
  const { chains, isPriced, tokensOf } = lists;
  const from = useMemo(
    () => freshAsset(pair.from, chains, tokensOf),
    [chains, pair.from, tokensOf]
  );
  const to = useMemo(
    () => freshAsset(pair.to, chains, tokensOf),
    [chains, pair.to, tokensOf]
  );
  const fromPrice = priceOf(from.token);
  // The networks' lists price one coin a little differently; it is one coin.
  const toPrice =
    from.token && to.token && isSameCoin(from.token, to.token)
      ? (fromPrice ?? priceOf(to.token))
      : priceOf(to.token);
  const prices = { from: fromPrice, to: toPrice };
  const hasDollars = fromPrice !== null && toPrice !== null;
  // Until the prices are there the choice stands: no figure changes its unit
  // under the eye of someone who has only just opened the page.
  const unit: AmountUnit =
    preferredUnit === "usd" && (hasDollars || !isPriced) ? "usd" : "coin";

  const coinOf = (side: BridgeSide): AmountCoin => ({
    decimals: (side === "from" ? from : to).token?.decimals ?? 18,
    priceUsd: prices[side]
  });

  const changePair = (next: BridgePair, patch: Partial<AmountEntry> = {}) => {
    setPair(next);
    setEntry((current) => {
      const moved = { ...current, ...patch };
      const { token } = freshAsset(next[moved.side], chains, tokensOf);

      return moveAmount(moved, {
        decimals: token?.decimals ?? 18,
        priceUsd: priceOf(token)
      });
    });
  };

  // Dollars typed, or brought by a link, before there was a price to count with.
  const waitingFor =
    entry.unit === "usd" && entry.text !== "" && entry.coins === ""
      ? prices[entry.side]
      : null;
  const entryDecimals = coinOf(entry.side).decimals;
  useEffect(() => {
    if (waitingFor !== null) {
      setEntry((current) =>
        moveAmount(current, { decimals: entryDecimals, priceUsd: waitingFor })
      );
    }
  }, [entryDecimals, waitingFor]);

  // A coin without a price cannot be written in dollars: back to coins, and what
  // was typed as dollars is not taken for coins.
  useEffect(() => {
    if (unit === "coin") {
      setEntry((current) =>
        current.unit === "usd" && current.coins === "" ? NO_AMOUNT : current
      );
    }
  }, [unit]);

  // What a link named by its contract gets its name, or gives way.
  useEffect(() => {
    let isStopped = false;

    for (const side of SIDES) {
      const contract = wanted[side];
      const chainId = pair[side].chain.id;

      if (!contract || !isPriced) {
        continue;
      }

      const settle = (asset: BridgeAsset["token"]) => {
        if (isStopped) {
          return;
        }

        setWanted(({ [side]: _done, ...rest }) => rest);

        if (asset) {
          setPair((current) =>
            current[side].token || current[side].chain.id !== chainId
              ? current
              : { ...current, [side]: { ...current[side], token: asset } }
          );
        }
      };
      const listed = tokensOf(chainId).find(
        ({ address }) => address.toLowerCase() === contract.toLowerCase()
      );

      if (listed) {
        settle(listed);
      } else {
        void findToken(chainId, contract).then(settle, () => settle(null));
      }
    }

    return () => {
      isStopped = true;
    };
  }, [isPriced, pair, tokensOf, wanted]);

  // A side whose network was picked before its tokens were known.
  useEffect(() => {
    for (const side of SIDES) {
      const { chain, token } = pair[side];
      const other = pair[otherSide(side)];

      if (token || wanted[side]) {
        continue;
      }

      const start = startingToken(
        tokensOf(chain.id),
        other.chain.id === chain.id ? other.token : null
      );

      if (start) {
        setPair((current) =>
          current[side].token || current[side].chain.id !== chain.id
            ? current
            : { ...current, [side]: { ...current[side], token: start } }
        );
      }
    }
  }, [pair, tokensOf, wanted]);

  /** Another network's page, opened from one: its own destination. */
  const shownSlugRef = useRef(networkSlug);
  useEffect(() => {
    if (shownSlugRef.current === networkSlug) {
      return;
    }

    shownSlugRef.current = networkSlug;
    const page = networkSlug ? findBridgeNetwork(networkSlug) : null;

    if (page) {
      setPair((current) =>
        current.to.chain.id === page.chainId
          ? current
          : pickAsset(current, "to", pageDestination(page))
      );
    }
  }, [networkSlug]);

  useEffect(() => {
    keptForm = isSent
      ? null
      : { contact, entry, networkSlug, pair, savedAt: Date.now() };
  }, [contact, entry, isSent, networkSlug, pair]);

  return {
    changePair,
    clear: () => setEntry(NO_AMOUNT),
    entry,
    from,
    hasDollars,
    /** Contracts from a link that have no name yet. */
    isLookingUp: Object.keys(wanted).length > 0,
    lists,
    pick: (side: BridgeSide, asset: BridgeAsset) =>
      changePair(pickAsset({ from, to }, side, asset)),
    prices,
    /** An amount to the last coin, as from a balance or a limit. */
    setCoins: (side: BridgeSide, coins: string) =>
      setEntry(enterCoins(coins, side, unit, coinOf(side))),
    /** Round dollars for someone without a balance to take a share of. */
    setDollars: (text: string) => {
      onUnitChange("usd");
      setEntry(
        enterAmount({ side: "from", text, unit: "usd" }, coinOf("from"))
      );
    },
    to,
    /**
     * Turns the way around. What was typed stays with its coin, 0.05 ETH being
     * no 0.05 GHO, so turning it twice changes nothing. Dollars stay where they
     * are: fifty paid are fifty paid in either coin.
     */
    turnAround: () =>
      changePair(
        { from: to, to: from },
        entry.unit === "coin" ? { side: otherSide(entry.side) } : {}
      ),
    type: (side: BridgeSide, text: string) =>
      setEntry(enterAmount({ side, text, unit }, coinOf(side))),
    unit
  };
};

export default useBridgeForm;
