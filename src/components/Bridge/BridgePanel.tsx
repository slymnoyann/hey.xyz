import { ArrowUpOnSquareIcon } from "@heroicons/react/24/outline";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import type { Address } from "viem";
import {
  QUICK_AMOUNT_PERCENTS,
  TradeNotice
} from "@/components/Shared/MoneySheet/AmountParts";
import Button from "@/components/Shared/UI/Button";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import {
  amountText,
  toCoinText,
  toDollarText
} from "@/helpers/bridge/amountEntry";
import {
  type BridgeAsset,
  type BridgeSide,
  isSameAsset,
  outlineAsset,
  startingToken
} from "@/helpers/bridge/assets";
import {
  addressContact,
  addressProblem,
  type BridgeContact,
  contactAddress
} from "@/helpers/bridge/contact";
import {
  type BridgeValue,
  bridgeCostTone,
  priceOf
} from "@/helpers/bridge/cost";
import {
  formatAboutUsd,
  formatAssetAmount,
  formatAssetUnits,
  formatWholeUsd,
  toUnits
} from "@/helpers/bridge/format";
import {
  type BridgeLink,
  buildBridgeLink,
  buildGasLink
} from "@/helpers/bridge/link";
import { reviewDecision } from "@/helpers/bridge/review";
import {
  BRIDGE_SETTINGS_KEY,
  type BridgeSettings,
  isDefaultSettings,
  readBridgeSettings,
  readPinnedBridgeChains,
  slippageDecimal,
  slippageWarning
} from "@/helpers/bridge/settings";
import {
  buildBridgeInviteText,
  buildGasInviteText
} from "@/helpers/bridge/share";
import { bridgeLeg, bridgeTracking } from "@/helpers/bridge/transfer";
import {
  arrivalsOf,
  type BridgeLeg,
  type BridgeRecord
} from "@/helpers/bridge/transferRecord";
import {
  nativeGasReserve,
  resolveAmountIssue,
  spendableBalance
} from "@/helpers/bridge/validation";
import cn from "@/helpers/cn";
import { isGasZipDepositChain } from "@/helpers/gaszip/chains";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatRawAmount, formatUsdLabel } from "@/helpers/lifi/amount";
import {
  bridgePathForChain,
  findBridgeNetwork,
  LENS_CHAIN_ID
} from "@/helpers/lifi/bridgePage";
import type { LifiChain } from "@/helpers/lifi/types";
import { shouldSkipNetworkPrefetch } from "@/helpers/navigation/prefetchGuards";
import { QUOTE_ONLY_ADDRESS } from "@/helpers/quoteOnlyAddress";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { bridgePeopleStore } from "@/store/persisted/useBridgePeopleStore";
import { bridgeTransferStore } from "@/store/persisted/useBridgeTransferStore";
import BridgeActivity from "./BridgeActivity";
import { formatCostPercent, formatCostUsd } from "./BridgeCostLabel";
import BridgeDetails from "./BridgeDetails";
import BridgeDock from "./BridgeDock";
import BridgeForm, { type AmountView } from "./BridgeForm";
import BridgeJourney from "./BridgeJourney";
import BridgePageActions from "./BridgePageActions";
import BridgeTabs, { type BridgeMode } from "./BridgeTabs";
import type { BridgeWalletState } from "./BridgeWallet";
import GasForm from "./GasForm";
import { contactName } from "./RecipientChip";
import SupportedNetworks from "./SupportedNetworks";
import useBridgeBalance from "./useBridgeBalance";
import useBridgeForm, { recallContact } from "./useBridgeForm";
import useBridgeOffers from "./useBridgeOffers";
import useBridgeTransfer, { type BridgeDraft } from "./useBridgeTransfer";
import useGasRefuel, {
  GAS_AMOUNTS_USD,
  type GasSelection,
  isGasAmount,
  recallGasSelection
} from "./useGasRefuel";
import useMarkFlight, { useUnitTurn } from "./useMarkFlight";

const loadAssetPicker = () => import("./AssetPicker");
const loadPickerWarmUp = () => import("./pickerWarmUp");
const AssetPicker = lazy(loadAssetPicker);
const BridgeHistory = lazy(() => import("./BridgeHistory"));
const BridgeSettingsModal = lazy(() => import("./BridgeSettingsModal"));
const BridgeShareDialog = lazy(() => import("./BridgeShareDialog"));
const RecipientSheet = lazy(() => import("./RecipientSheet"));

const MASK = "••••";
const PINNED_CHAINS_KEY = "hey-lifi-pinned-chains";
/** The wallet has asked for this long and nobody has answered. */
const STALL_MS = 60_000;
/** A tap within this of a new figure was meant for the old one. */
const SETTLE_MS = 500;
/** What to try without a balance to take a share of. */
const QUICK_AMOUNT_DOLLARS = [20, 50, 100, 500] as const;
const LENS_BRIDGE_URL = "https://lens.xyz/bridge";
/** Enough for some dozens of transactions where people go most. */
const TOP_UP_USD = 2;
/** Whoever has this much there has no need of more. */
const ENOUGH_GAS_USD = 0.3;
/** Under this the coins for the fee would be most of the transfer. */
const TOP_UP_FROM_USD = 5;
const STANDING_AGE_MS = 5 * 60_000;
const CHECK_AGAIN_MS = 5_000;
/** What the page's header covers. */
const HEADER_PX = 48;
/** The page itself comes first. */
const WARM_UP_AFTER_MS = 1_200;
/** By now what was sent has left the wallet. */
const RECOUNT_AFTER_MS = 3_000;
/** Of what was received lately, as many as fit beside each other. */
const RECENT_ASSETS = 4;

/** A share of a balance, cut to what a person would type. */
const toShareText = (raw: bigint, decimals: number): string => {
  const [whole, fraction = ""] = formatRawAmount(raw, decimals).split(".");
  const zeros = fraction.match(/^0*/)?.[0].length ?? 0;
  const kept = fraction
    .slice(0, whole === "0" ? Math.max(6, zeros + 3) : 6)
    .replace(/0+$/, "");

  return kept ? `${whole}.${kept}` : whole === "0" ? "" : whole;
};

const isNative = ({ chain, token }: BridgeAsset): boolean =>
  Boolean(token && chain.nativeToken) &&
  token?.address.toLowerCase() === chain.nativeToken?.address.toLowerCase();

/** The coin a network takes its fee in, as an asset to read a balance of. */
const feeAsset = ({ chain }: BridgeAsset): BridgeAsset => ({
  chain,
  token: chain.nativeToken
});

const isSameWallet = (
  left: string | null | undefined,
  right: string | null | undefined
): boolean => Boolean(left) && left?.toLowerCase() === right?.toLowerCase();

interface BridgePanelProps {
  /** Where the page's header takes the buttons that belong to the form. */
  headerSlot: HTMLElement | null;
  /** What a link had filled in, read once. */
  link: BridgeLink | null;
  /** Opened from a trade that lacks ETH for its fee. */
  needsBaseEth?: boolean;
  networkSlug: string | null;
  /** How a transfer stands, for the browser's tab. */
  onStatusChange: (status: string | null) => void;
  /** What the page's back button does first, or null to leave the page. */
  onStepBackChange: (stepBack: (() => void) | null) => void;
  /** A transfer to look at right away, from a notice about it. */
  transferId: string | null;
  wallet: BridgeWalletState;
}

const BridgePanel = ({
  headerSlot,
  link,
  needsBaseEth = false,
  networkSlug,
  onStatusChange,
  onStepBackChange,
  transferId,
  wallet
}: BridgePanelProps) => {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const { address } = wallet;
  /**
   * Whose balance is shown and who the price is for. Neither needs a signature,
   * so neither waits for the wallet; the connected one wins, because it pays.
   */
  const owner = (address ?? currentAccount?.owner ?? null) as Address | null;
  const ownAccount = useMemo<BridgeContact | null>(
    () =>
      currentAccount
        ? {
            account: currentAccount.address,
            person: {
              avatar: getAvatar(currentAccount),
              name: `@${getAccount(currentAccount).username}`
            },
            wallet: currentAccount.owner ?? null
          }
        : null,
    [currentAccount]
  );

  const [settings, setSettings] = useState<BridgeSettings>(() => {
    const kept = readBridgeSettings();

    return link?.amount ? { ...kept, unit: link.amount.unit } : kept;
  });
  const [contact, setContact] = useState<BridgeContact | null>(() => {
    const linked = link?.recipient;

    if (!linked) {
      return link ? null : recallContact(networkSlug);
    }

    return isSameWallet(linked, owner)
      ? null
      : isSameWallet(linked, ownAccount?.account)
        ? ownAccount
        : addressContact(linked);
  });
  /** Filled in by a link, or a moment ago on this page. */
  const [openingGas] = useState<GasSelection | null>(() =>
    link?.gas
      ? {
          eachUsd: isGasAmount(link.gas.eachUsd) ? link.gas.eachUsd : 2,
          targets: link.gas.targets
        }
      : link || needsBaseEth || networkSlug
        ? null
        : recallGasSelection()
  );
  const [isGas, setIsGas] = useState(openingGas !== null);
  const [pickedRoute, setPickedRoute] = useState<string | null>(null);
  const [isTopUpOn, setIsTopUpOn] = useState(false);
  const [dialog, setDialog] = useState<
    BridgeSide | "history" | "recipient" | "settings" | "share" | null
  >(null);
  const [pinnedChains, setPinnedChains] = useState<number[]>(() =>
    readPinnedBridgeChains(PINNED_CHAINS_KEY)
  );
  /** The question a review was opened for; any other one closes it. */
  const [review, setReview] = useState<{ key: string; raw: bigint } | null>(
    null
  );
  const [hasConsent, setHasConsent] = useState(false);
  const [wasDeclined, setWasDeclined] = useState(false);
  const [isStalled, setIsStalled] = useState(false);
  /** Looked up again rather than just sent. */
  const [isLookingBack, setIsLookingBack] = useState(transferId !== null);
  const closeDialog = () => setDialog(null);

  const cardRef = useRef<HTMLElement>(null);
  const takeOff = useMarkFlight(cardRef);
  const turnUnit = useUnitTurn(cardRef);

  useEffect(() => {
    localStorage.setItem(BRIDGE_SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(PINNED_CHAINS_KEY, JSON.stringify(pinnedChains));
  }, [pinnedChains]);

  useEffect(() => {
    bridgeTransferStore.getState().setBridgeOpen(true);

    return () => bridgeTransferStore.getState().setBridgeOpen(false);
  }, []);

  const [isSent, setIsSent] = useState(false);
  const form = useBridgeForm({
    contact,
    isSent,
    link,
    needsBaseEth,
    networkSlug,
    onUnitChange: (unit) => setSettings((current) => ({ ...current, unit })),
    preferredUnit: settings.unit
  });
  const { entry, from, lists, prices, to, unit } = form;
  const { chains, lifiChainIds, tokensOf } = lists;

  const gasRecipient = contact ? contactAddress(contact, null) : owner;
  const [isLiveGas, setIsLiveGas] = useState(true);
  const gas = useGasRefuel({
    chains,
    gasZipChains: lists.gasZipChains,
    initial: openingGas,
    isLive: isLiveGas,
    isOn: isGas,
    owner,
    payAsset: from,
    payPrice: prices.from,
    recipient: gasRecipient ?? QUOTE_ONLY_ADDRESS
  });
  /** What pays, on either form. */
  const paying = isGas ? gas.from : from;
  const payPrice = isGas ? gas.price : prices.from;

  const balance = useBridgeBalance(owner, paying);
  const fromDecimals = paying.token?.decimals ?? 18;
  const gasReserve = isNative(paying)
    ? nativeGasReserve(paying.token?.symbol ?? "", payPrice)
    : 0n;
  const spendable =
    balance.balance === null
      ? null
      : spendableBalance(balance.balance, gasReserve);

  // A Hey name receives on Lens and nowhere else, whatever is picked afterwards.
  const contactWallet =
    contact && contactAddress(contact, isGas ? null : to.chain.id);
  const isRecipientOk =
    contact === null ||
    (contactWallet !== null &&
      addressProblem(contactWallet, [
        from.token?.address,
        to.token?.address
      ]) === null);
  const recipient = contactWallet ?? owner ?? QUOTE_ONLY_ADDRESS;
  const hasOtherRecipient =
    contact !== null && !isSameWallet(contactWallet, owner);
  const slippage = slippageDecimal(settings);

  const isMine = useCallback(
    (paidBy: string) =>
      isSameWallet(address, paidBy) ||
      isSameWallet(currentAccount?.owner, paidBy),
    [address, currentAccount?.owner]
  );
  const { dismiss, mine, open, run, start } = useBridgeTransfer({
    canResume:
      entry.text === "" && link === null && gas.selection.targets.length === 0,
    isMine,
    onArrived: () => recount(),
    openId: transferId
  });
  const hasRunHash = Boolean(run?.hash);
  useEffect(() => setIsSent(hasRunHash), [hasRunHash]);

  /** What the last transfer took from one place and brought to another. */
  const recount = () => {
    balance.refresh();

    if (owner && mine[0]) {
      const assets = [mine[0].from, ...arrivalsOf(mine[0])].flatMap(
        (leg) => assetOf(leg) ?? []
      );

      void loadPickerWarmUp().then(({ recountAssets }) =>
        recountAssets(owner, assets)
      );
    }
  };
  const recountRef = useRef(recount);
  recountRef.current = recount;
  useEffect(() => {
    if (!hasRunHash) {
      return;
    }

    const timer = window.setTimeout(
      () => recountRef.current(),
      RECOUNT_AFTER_MS
    );

    return () => window.clearTimeout(timer);
  }, [hasRunHash]);

  /** Has the picker's code and what it lists here before it is opened. */
  const warmUp = (account: Address | null) => {
    void loadAssetPicker();

    if (lifiChainIds.size > 0) {
      void loadPickerWarmUp().then(({ warmUpPicker }) =>
        warmUpPicker({
          account,
          chainId: from.chain.id,
          chains,
          lifiChainIds,
          queryClient
        })
      );
    }
  };
  const warmUpRef = useRef(warmUp);
  warmUpRef.current = warmUp;
  useEffect(() => {
    if (lifiChainIds.size === 0 || shouldSkipNetworkPrefetch()) {
      return;
    }

    return scheduleIdle(() => warmUpRef.current(owner), {
      delayMs: WARM_UP_AFTER_MS
    });
  }, [lifiChainIds, owner]);
  const isIdle = run === null;
  useEffect(() => setIsLiveGas(isIdle), [isIdle]);

  // Whoever has nothing to pay a fee with there cannot move what arrives.
  const isLeavingForToken =
    from.chain.id !== to.chain.id && to.token !== null && !isNative(to);
  const arrivalGas = useBridgeBalance(
    isLeavingForToken && owner !== null && !hasOtherRecipient ? owner : null,
    feeAsset(to)
  );
  const arrivalGasPrice = priceOf(to.chain.nativeToken);
  const lacksArrivalGas =
    arrivalGas.state === "ready" &&
    arrivalGas.balance !== null &&
    arrivalGasPrice !== null &&
    toUnits(arrivalGas.balance, to.chain.nativeToken?.decimals ?? 18) *
      arrivalGasPrice <
      ENOUGH_GAS_USD;
  const canTopUp = isLeavingForToken && (isTopUpOn || lacksArrivalGas);

  const offers = useBridgeOffers({
    entry,
    from,
    isLive: run === null && !isGas,
    isPossible: isRecipientOk && !isGas,
    lists,
    owner,
    pickedId: pickedRoute,
    prices,
    recipient,
    settings,
    slippage,
    to,
    topUpUsd: canTopUp && isTopUpOn ? TOP_UP_USD : null
  });
  const {
    amountRaw,
    cost,
    isEstimate,
    isExactReceipt,
    isFindingLimit,
    limit,
    pairKey,
    payUnits,
    payUsd,
    receiveUnits,
    receiveUsd
  } = offers;
  const isSwap = offers.isSwap && !isGas;
  const gasLoss =
    gas.quote && gas.paidUsd !== null && gas.receivedUsd !== null
      ? Math.max(0, gas.paidUsd - gas.receivedUsd)
      : null;
  const gasValue: BridgeValue | null =
    gasLoss !== null && gas.paidUsd && gas.receivedUsd !== null
      ? {
          paidUsd: gas.paidUsd,
          parts: {
            carrierUsd: gasLoss,
            mixedUsd: null,
            networkUsd: null,
            priceUsd: null
          },
          percent: (gasLoss / gas.paidUsd) * 100,
          receivedUsd: gas.receivedUsd,
          usd: gasLoss
        }
      : null;
  // The two forms end in the same look at the transfer, and the same button.
  const { hasNoRoute, isCutOff, isWaiting, quote, refresh, value } = isGas
    ? { ...gas, value: gasValue }
    : offers;

  // What is typed is held against the balance at once, what it takes to receive
  // a fixed amount only when someone has said what that is.
  const payRaw = isGas
    ? gas.payRaw
    : isExactReceipt
      ? (quote?.payRaw ?? null)
      : amountRaw;
  const issue = resolveAmountIssue({
    amount:
      isExactReceipt || isGas ? (payRaw === null ? "" : "1") : entry.coins,
    balance: balance.state === "ready" ? balance.balance : null,
    decimals: fromDecimals,
    gasReserve,
    parsed: payRaw
  });
  const isTooMuch = issue?.kind === "insufficient";

  // The fee of the network it leaves from is paid in that network's own coin.
  const departureGas = useBridgeBalance(
    from.token && !isNative(from) && !isGas ? owner : null,
    feeAsset(from)
  );
  const lacksDepartureGas =
    departureGas.state === "ready" && departureGas.balance === 0n;

  /** All that would make it another transfer. */
  const transferKey = JSON.stringify([
    address,
    recipient,
    ...(isGas
      ? [gas.from.chain.id, gas.selection]
      : [
          pairKey,
          entry.side,
          amountRaw?.toString(),
          slippage,
          settings.priority,
          settings.muted,
          canTopUp && isTopUpOn
        ])
  ]);
  const isReviewing = review !== null && review.key === transferKey;

  // A contract wallet has its address where it was set up, and nowhere else.
  const arrivalChainId = isGas
    ? (gas.selection.targets.find((id) => id !== LENS_CHAIN_ID) ??
      LENS_CHAIN_ID)
    : to.chain.id;
  const { data: standing } = useQuery({
    enabled:
      isRecipientOk &&
      (hasOtherRecipient ||
        (isReviewing && owner !== null && !isSwap && !isGas)),
    queryFn: async () => {
      const { checkRecipient } = await import(
        "@/helpers/bridge/checkRecipient"
      );

      return checkRecipient({
        address: recipient as Address,
        chainId: arrivalChainId,
        homeChainIds: [from.chain.id]
      });
    },
    queryKey: ["bridge", "standing", recipient, arrivalChainId, from.chain.id],
    refetchInterval: ({ state }) =>
      state.status === "error" ? CHECK_AGAIN_MS : false,
    retry: 1,
    staleTime: STANDING_AGE_MS
  });
  const isWalletMissing = standing === "missing" && !isGas;
  /** A Hey name or the address of its account, and the money goes elsewhere. */
  const isLensOnly =
    contact !== null && (contactWallet === null || standing === "lensOnly");
  /** Nothing leaves for someone else's address before it has been looked at. */
  const isUnchecked = hasOtherRecipient && standing === undefined;

  const costTone = bridgeCostTone(value);
  const isDear = costTone === "danger";
  const needsConsent = isDear || isWalletMissing;

  const draft = useMemo<BridgeDraft | null>(() => {
    if (!(quote && owner)) {
      return null;
    }

    const person = hasOtherRecipient ? (contact?.person ?? null) : null;

    if (isGas) {
      const [first, ...others] = gas.legs;

      return first
        ? {
            from: bridgeLeg(
              gas.from,
              quote.payRaw,
              fromDecimals,
              value?.paidUsd ?? null
            ),
            gasTopUp: null,
            minimum: null,
            others,
            owner,
            person,
            recipient,
            seconds: quote.durationSeconds,
            to: first,
            tracking: bridgeTracking(quote),
            via: quote.viaLabel
          }
        : null;
    }

    const feeCoin = to.chain.nativeToken;
    const topUp = quote.gasTopUp;

    return {
      from: bridgeLeg(
        from,
        quote.payRaw,
        fromDecimals,
        value?.paidUsd ??
          (prices.from === null
            ? null
            : toUnits(quote.payRaw, fromDecimals) * prices.from)
      ),
      gasTopUp:
        topUp && feeCoin
          ? {
              symbol: feeCoin.symbol,
              units:
                topUp.raw === null
                  ? null
                  : toUnits(topUp.raw, feeCoin.decimals),
              usd: topUp.usd
            }
          : null,
      minimum:
        quote.minimumRaw === null || quote.minimumRaw === quote.receiveRaw
          ? null
          : quote.minimumRaw.toString(),
      owner,
      person,
      recipient,
      seconds: quote.durationSeconds,
      to: bridgeLeg(
        to,
        quote.receiveRaw,
        quote.receiveDecimals,
        value?.receivedUsd ?? quote.receiveUsd
      ),
      tracking: bridgeTracking(quote),
      via: quote.viaLabel
    };
  }, [
    contact?.person,
    from,
    fromDecimals,
    gas.from,
    gas.legs,
    hasOtherRecipient,
    isGas,
    owner,
    prices.from,
    quote,
    recipient,
    to,
    value?.paidUsd,
    value?.receivedUsd
  ]);

  // The figure under the finger must not be younger than the finger's decision.
  const settledAtRef = useRef(0);
  const shownRaw = draft && `${draft.from.amount}>${draft.to.amount}`;
  useEffect(() => {
    settledAtRef.current = performance.now() + SETTLE_MS;
  }, [isReviewing, shownRaw]);

  const isAsking = run?.stage === "wallet";
  const askedPhase = run?.phase;
  useEffect(() => {
    setIsStalled(false);

    if (!isAsking) {
      return;
    }

    const timer = window.setTimeout(() => setIsStalled(true), STALL_MS);

    return () => window.clearTimeout(timer);
  }, [askedPhase, isAsking]);

  // Opened from the end of a long list of routes, the next screen would begin
  // somewhere in its middle: a new screen is seen from its top.
  const isOnForm = run === null && !isReviewing;
  const wasOnFormRef = useRef(isOnForm);
  useEffect(() => {
    if (wasOnFormRef.current === isOnForm) {
      return;
    }

    wasOnFormRef.current = isOnForm;
    const card = cardRef.current;

    // What was pressed is gone, and the focus with it: a keyboard or a screen
    // reader goes on from the top of the new screen.
    if (document.activeElement === document.body) {
      card?.focus({ preventScroll: true });
    }

    if (card && card.getBoundingClientRect().top < HEADER_PX) {
      card.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start"
      });
    }
  }, [isOnForm]);

  const stage = run?.stage;
  useEffect(() => {
    onStatusChange(
      stage === "moving"
        ? t("lifi.statusPending")
        : stage === "arrived"
          ? `✓ ${t("lifi.statusCompleted")}`
          : null
    );

    return () => onStatusChange(null);
  }, [onStatusChange, stage, t]);

  /**
   * Shares of a balance for whoever has one, dollars for everyone else: a
   * visitor cannot take a quarter of nothing, but knows what fifty dollars are.
   */
  const hasBalance =
    owner !== null && !(balance.state === "ready" && spendable === 0n);
  const shareOf = (percent: number): string =>
    spendable === null
      ? ""
      : toShareText((spendable * BigInt(percent)) / 100n, fromDecimals);
  const quickAmounts = hasBalance
    ? [
        ...QUICK_AMOUNT_PERCENTS.map((percent) => ({
          label: formatLocaleNumber(
            percent / 100,
            { maximumFractionDigits: 0, style: "percent" },
            locale
          ),
          value: String(percent)
        })),
        { label: t("lifi.max"), value: "100" }
      ]
    : QUICK_AMOUNT_DOLLARS.map((dollars) => ({
        label: formatWholeUsd(dollars, locale),
        value: String(dollars)
      }));
  const quickAmount =
    entry.side === "from" && entry.text
      ? (quickAmounts.find(({ value: key }) =>
          hasBalance
            ? shareOf(Number(key)) === entry.coins
            : entry.unit === "usd" && entry.text === key
        )?.value ?? "")
      : "";
  const sendShare = (percent: number) => {
    const share = shareOf(percent);

    if (share) {
      hapticSelection();
      form.setCoins("from", share);
    }
  };

  const changeUnit = () => {
    hapticSelection();
    turnUnit();
    setSettings((current) => ({
      ...current,
      unit: unit === "usd" ? "coin" : "usd"
    }));
  };

  const handleSwapSides = () => {
    hapticSelection();
    takeOff(true);
    setPickedRoute(null);
    form.turnAround();
  };

  const handleSelectNetwork = (chain: LifiChain) => {
    hapticSelection();
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });

    if (chain.id === to.chain.id) {
      return;
    }

    setPickedRoute(null);
    form.changePair({
      from,
      to:
        chain.id === from.chain.id
          ? { chain, token: startingToken(tokensOf(chain.id), from.token) }
          : { chain, token: chain.nativeToken }
    });

    const path = bridgePathForChain(chain.id, chain.name);

    if (findBridgeNetwork(path.split("/").pop() ?? "")) {
      void navigate(path, { replace: true });
    }
  };

  const openReview = () => {
    if (!quote) {
      return;
    }

    hapticSelection();
    takeOff();
    setHasConsent(false);
    setWasDeclined(false);
    setReview({ key: transferKey, raw: quote.receiveRaw });
  };

  const closeReview = useCallback(() => {
    takeOff();
    setReview(null);
  }, [takeOff]);

  /** Back to the form; a transfer on its way goes on in a line above it. */
  const leaveRun = useCallback(() => {
    takeOff();
    dismiss();
    setIsLookingBack(false);
    setReview(null);
  }, [dismiss, takeOff]);

  const stepBack =
    run === null
      ? isReviewing
        ? closeReview
        : null
      : run.stage === "wallet"
        ? null
        : leaveRun;
  useEffect(() => {
    onStepBackChange(stepBack);

    return () => onStepBackChange(null);
  }, [onStepBackChange, stepBack]);

  const handleConfirm = async () => {
    if (
      !(address && draft && quote && isReviewing) ||
      isWaiting ||
      issue !== null ||
      performance.now() < settledAtRef.current
    ) {
      return;
    }

    if (isLensOnly || isUnchecked || (needsConsent && !hasConsent)) {
      return;
    }

    if (
      reviewDecision(
        { expiresAt: quote.expiresAt, priceImpactPercent: null },
        hasConsent,
        Date.now()
      ) === "refresh"
    ) {
      refresh();
      return;
    }

    hapticSelection();
    setWasDeclined(false);
    setIsLookingBack(false);
    const outcome = await start(draft, quote);

    setWasDeclined(outcome === "rejected");

    if (outcome === "sent" && contact && hasOtherRecipient) {
      bridgePeopleStore.getState().remember(contact);
    }
  };

  const changeMode = (mode: BridgeMode) => {
    setPickedRoute(null);
    setReview(null);
    setIsGas(mode === "gas");
  };

  const startOver = () => {
    leaveRun();
    form.clear();
    gas.clear();
    setPickedRoute(null);
    setIsTopUpOn(false);
    setContact(null);
  };

  const openRecord = (id: string) => {
    takeOff();
    setIsLookingBack(true);
    setReview(null);
    open(id);
  };

  /** A side of a sent transfer, as something to send again. */
  const assetOf = (leg: BridgeLeg): BridgeAsset | null => {
    const outline = outlineAsset(leg.chainId);
    const chain =
      chains.find(({ id }) => id === leg.chainId) ?? outline?.chain ?? null;

    return (
      chain && {
        chain,
        token: {
          address: leg.tokenAddress,
          chainId: leg.chainId,
          coinKey: null,
          decimals: leg.decimals,
          logoURI: leg.tokenLogo,
          name: leg.symbol,
          priceUSD: null,
          symbol: leg.symbol
        }
      }
    );
  };

  const recentlyReceived = (): BridgeAsset[] => {
    const seen = new Map<string, BridgeAsset>();

    for (const record of mine) {
      const asset = assetOf(record.to);

      if (asset?.token && !isSameAsset(asset, to)) {
        seen.set(`${asset.chain.id}:${asset.token.address}`, asset);
      }
    }

    return [...seen.values()].slice(0, RECENT_ASSETS);
  };

  /** The same once more, down to whom it goes to. */
  const repeat = (record: BridgeRecord) => {
    const again = { from: assetOf(record.from), to: assetOf(record.to) };

    leaveRun();

    if (!(again.from && again.to)) {
      return;
    }

    const coins = formatRawAmount(
      BigInt(record.from.amount),
      record.from.decimals
    );

    const arrivals = arrivalsOf(record);

    setPickedRoute(null);
    setIsGas(arrivals.length > 1);
    setContact(
      isSameWallet(record.recipient, record.owner)
        ? null
        : (bridgePeopleStore
            .getState()
            .people.find((known) =>
              isSameWallet(
                contactAddress(known, record.to.chainId),
                record.recipient
              )
            ) ?? addressContact(record.recipient))
    );

    if (arrivals.length > 1) {
      const each = (record.from.usd ?? 0) / arrivals.length;

      gas.restore({
        // The sum it was sent with, which prices have moved a little since.
        eachUsd: GAS_AMOUNTS_USD.reduce((best, usd) =>
          Math.abs(usd - each) < Math.abs(best - each) ? usd : best
        ),
        targets: arrivals.map(({ chainId }) => chainId)
      });
      form.changePair({ from: again.from, to });
      return;
    }

    setSettings((current) => ({ ...current, unit: "coin" }));
    form.changePair(
      { from: again.from, to: again.to },
      { coins, side: "from", text: coins, unit: "coin" }
    );
  };
  const shownRecord = mine.find(({ id }) => id === run?.id);

  const coinAmount = (raw: bigint, decimals: number, symbol = "") =>
    `${formatAssetAmount(raw, decimals, locale)} ${symbol}`.trim();
  const viewOf = (
    side: BridgeSide,
    units: number | null,
    usd: number | null
  ): AmountView => {
    const isTyped = entry.side === side;
    const isInDollars = unit === "usd";
    const asset = side === "from" ? from : to;
    const decimals = asset.token?.decimals ?? 18;
    // Typed dollars are those dollars in either unit; any others go by the
    // price of the answer, so turning the unit does not change the figure.
    const dollars = isTyped && entry.unit === "usd" ? Number(entry.text) : usd;
    const coins =
      units === null
        ? "0"
        : formatAssetUnits(
            isTyped && entry.coins ? Number(entry.coins) : units,
            locale
          );

    return {
      figure: isInDollars
        ? dollars
          ? formatUsdLabel(dollars, locale).replace("$", "")
          : null
        : units === null
          ? null
          : coins,
      isTyped,
      isWaiting: !isTyped && isEstimate,
      text:
        isTyped && (entry.unit === unit || !isInDollars)
          ? amountText(entry, unit, prices[side])
          : isInDollars
            ? toDollarText(dollars ?? 0)
            : units === null
              ? ""
              : toCoinText(units, decimals),
      worth: isInDollars
        ? `${coins} ${asset.token?.symbol ?? ""}`
        : settings.hideBalances
          ? MASK
          : formatAboutUsd(dollars, locale)
    };
  };
  const typedUnits =
    amountRaw === null ? null : isExactReceipt ? receiveUnits : payUnits;
  /** The most the route carries, written like the amounts are. */
  const limitText =
    limit === null
      ? ""
      : unit === "usd" && prices.from !== null
        ? formatUsdLabel(toUnits(limit, fromDecimals) * prices.from, locale)
        : coinAmount(limit, fromDecimals, from.token?.symbol);

  const lensOnlyNotice =
    isLensOnly && contact ? (
      <TradeNotice>
        {formatTranslation(t("lifi.recipientLensOnly"), {
          address: contactName(contact, contactWallet ?? contact.account),
          network: isGas ? t("lifi.gasTab") : to.chain.name
        })}
      </TradeNotice>
    ) : null;
  const notice = ((): ReactNode => {
    if (lensOnlyNotice) {
      return lensOnlyNotice;
    }

    if (issue?.kind === "gasReserve") {
      return (
        <TradeNotice>
          {formatTranslation(t("lifi.gasReserveRequired"), {
            amount: formatAssetAmount(issue.available, fromDecimals, locale),
            symbol: paying.token?.symbol ?? ""
          })}
        </TradeNotice>
      );
    }

    if (hasNoRoute && isCutOff) {
      return <TradeNotice tone="info">{t("lifi.pricesFailed")}</TradeNotice>;
    }

    if (hasNoRoute && !isTooMuch && !isFindingLimit) {
      const isLensInvolved =
        !isGas &&
        (from.chain.id === LENS_CHAIN_ID || to.chain.id === LENS_CHAIN_ID);

      return (
        <TradeNotice tone="info">
          {limit === null
            ? t(
                settings.muted.length > 0 && !isGas
                  ? "lifi.noRouteMuted"
                  : "lifi.noRouteHint"
              )
            : formatTranslation(t("lifi.routeLimit"), { amount: limitText })}
          {isLensInvolved ? (
            <>
              {" "}
              <a
                className="font-semibold text-text-primary underline"
                href={LENS_BRIDGE_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                {t("lifi.lensBridgeLink")}
              </a>
            </>
          ) : null}
        </TradeNotice>
      );
    }

    return null;
  })();

  /** The page's one button, on the form. */
  const formAction = ((): {
    isDisabled?: boolean;
    isLoading?: boolean;
    label: string;
    onClick?: () => void;
  } => {
    if (slippage === null) {
      return {
        label: t("experience.invalidSlippage"),
        onClick: () => setDialog("settings")
      };
    }

    if (isGas && lists.isGasZipDown) {
      return { label: t("lifi.tryAgain"), onClick: lists.retry };
    }

    if (isLensOnly) {
      return {
        label: t("lifi.checkRecipient"),
        onClick: () => setDialog("recipient")
      };
    }

    if (isGas && gas.count === 0) {
      return { isDisabled: true, label: t("lifi.selectChain") };
    }

    if (!isGas && amountRaw === null) {
      return {
        isDisabled: true,
        label: entry.text ? t("lifi.quoting") : t("lifi.enterAmount")
      };
    }

    if (isTooMuch) {
      return {
        isDisabled: true,
        label: formatTranslation(t("lifi.insufficientCta"), {
          symbol: paying.token?.symbol ?? ""
        })
      };
    }

    if (issue && issue.kind !== "empty") {
      return { isDisabled: true, label: t("lifi.checkAmount") };
    }

    if (!isRecipientOk) {
      return {
        label: t("lifi.checkRecipient"),
        onClick: () => setDialog("recipient")
      };
    }

    if (hasNoRoute && isFindingLimit) {
      return { isDisabled: true, label: t("lifi.quoting") };
    }

    if (limit !== null) {
      return {
        label: formatTranslation(t("lifi.useAmount"), { amount: limitText }),
        onClick: () => {
          hapticSelection();
          form.setCoins("from", toShareText(limit, fromDecimals));
        }
      };
    }

    if (hasNoRoute) {
      return {
        label: t("lifi.tryAgain"),
        onClick: () => {
          lists.retry();
          void queryClient.invalidateQueries({ queryKey: ["bridge", "limit"] });
          refresh();
        }
      };
    }

    if (!address) {
      return {
        isLoading: wallet.isWaiting,
        label: t("lifi.connectWallet"),
        onClick: () => setShowAuthModal(true, "login")
      };
    }

    return quote
      ? { label: t("lifi.review"), onClick: openReview }
      : { isDisabled: true, label: t("lifi.quoting") };
  })();

  const reviewNotice = ((): ReactNode => {
    if (!(draft && quote)) {
      return null;
    }

    const before = review?.raw ?? quote.receiveRaw;
    const isLess = quote.receiveRaw * 1000n < before * 999n;
    // Across and Gas.zip pay what they quoted: nothing can slip.
    const warning = draft.minimum === null ? null : slippageWarning(settings);

    return (
      <div className="mt-2.5 space-y-2.5 empty:hidden">
        {wasDeclined ? (
          <TradeNotice tone="info">{t("lifi.declined")}</TradeNotice>
        ) : null}
        {lensOnlyNotice ? (
          lensOnlyNotice
        ) : isWalletMissing ? (
          <TradeNotice>
            {formatTranslation(t("lifi.walletMissing"), {
              network: to.chain.name
            })}
          </TradeNotice>
        ) : hasOtherRecipient ? (
          <TradeNotice
            tone={
              contact?.account || (contact?.person && standing !== "contract")
                ? "info"
                : "warning"
            }
          >
            {formatTranslation(
              t(
                // A Hey account is one by nature, and its owner can spend from it.
                standing === "contract" && !contact?.account
                  ? "lifi.recipientIsContract"
                  : contact?.person
                    ? "lifi.personReceives"
                    : standing === "unused"
                      ? "lifi.recipientUnused"
                      : "lifi.otherRecipient"
              ),
              {
                address: contact ? contactName(contact, recipient) : "",
                network: to.chain.name
              }
            )}
          </TradeNotice>
        ) : null}
        {lacksDepartureGas ? (
          <TradeNotice tone="warning">
            {formatTranslation(t("lifi.noGas"), {
              network: from.chain.name,
              symbol: from.chain.nativeToken?.symbol ?? ""
            })}
          </TradeNotice>
        ) : null}
        {isLess ? (
          <TradeNotice tone="warning">
            {formatTranslation(t("lifi.priceMoved"), {
              amount: coinAmount(before, quote.receiveDecimals, draft.to.symbol)
            })}
          </TradeNotice>
        ) : null}
        {warning ? (
          <TradeNotice tone={warning === "high" ? "danger" : "warning"}>
            {t(warning === "high" ? "lifi.slippageHigh" : "lifi.slippageLow")}
          </TradeNotice>
        ) : null}
        {needsConsent ? (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-control bg-danger-600/8 px-3 py-2.5 text-danger-text text-xs ring-1 ring-danger-600/15 dark:ring-danger-600/20">
            <input
              checked={hasConsent}
              className="size-5 shrink-0 cursor-pointer rounded border-danger-text bg-transparent text-brand-600"
              onChange={(event) => setHasConsent(event.target.checked)}
              type="checkbox"
            />
            <span className="self-center text-pretty">
              {isDear && value
                ? formatTranslation(t("lifi.highImpact"), {
                    amount: formatCostUsd(value.usd, locale),
                    percent: formatCostPercent(value.percent, locale)
                  })
                : t("lifi.walletMissingConsent")}
            </span>
          </label>
        ) : null}
      </div>
    );
  })();

  const formPair = { from, to };

  const balanceText = settings.hideBalances
    ? MASK
    : unit === "usd" && payPrice !== null
      ? formatUsdLabel(
          toUnits(balance.balance ?? 0n, fromDecimals) * payPrice,
          locale
        ) || "$0"
      : coinAmount(balance.balance ?? 0n, fromDecimals, paying.token?.symbol);
  const gasCoins =
    gas.payRaw === null
      ? null
      : formatAssetUnits(toUnits(gas.payRaw, fromDecimals), locale);
  const gasDollars =
    gas.paidUsd === null ? null : formatUsdLabel(gas.paidUsd, locale);

  const gasForm = (
    <GasForm
      balance={balance}
      balanceText={balanceText}
      eachUsd={gas.eachUsd}
      from={gas.from}
      isDown={lists.isGasZipDown}
      isHidden={settings.hideBalances}
      isTooMuch={isTooMuch}
      networks={gas.networks}
      onEach={gas.setEachUsd}
      onOpenPicker={() => setDialog("from")}
      onOpenRecipient={() => setDialog("recipient")}
      onPickerIntent={() => warmUp(owner)}
      onToggle={gas.toggle}
      onTurnUnit={gas.price === null ? undefined : changeUnit}
      payFigure={unit === "usd" ? gasDollars : gasCoins}
      payWorth={
        unit === "usd"
          ? `${gasCoins ?? "0"} ${gas.from.token?.symbol ?? ""}`
          : settings.hideBalances
            ? MASK
            : formatAboutUsd(gas.paidUsd, locale)
      }
      recipient={hasOtherRecipient ? contact : null}
      recipientAddress={contactWallet}
      unit={unit}
    >
      {notice ? (
        <div className="motion-fade-in flex min-h-21 flex-col justify-center">
          {notice}
        </div>
      ) : (
        <BridgeDetails
          cost={gasValue}
          costParts={gasValue?.parts ?? null}
          isExactReceipt={false}
          isWaiting={gas.isWaiting}
          offers={[]}
          onSelectOffer={setPickedRoute}
          payDecimals={fromDecimals}
          paySymbol={gas.from.token?.symbol ?? ""}
          quote={gas.quote}
          receiveSymbol=""
          topUp={null}
        />
      )}
    </GasForm>
  );

  const pairForm = (
    <BridgeForm
      balance={balance}
      balanceText={balanceText}
      expiresAt={isEstimate ? null : (quote?.expiresAt ?? null)}
      isQuickDisabled={
        hasBalance ? balance.state !== "ready" : prices.from === null
      }
      isQuoting={isWaiting}
      isTooMuch={isTooMuch}
      onAmountChange={form.type}
      onAmountFocus={lists.refreshPrices}
      onEnter={
        formAction.isDisabled || formAction.isLoading
          ? undefined
          : formAction.onClick
      }
      onMax={() => sendShare(100)}
      onOpenPicker={setDialog}
      onOpenRecipient={() => setDialog("recipient")}
      onPickerIntent={() => warmUp(owner)}
      onQuickAmount={(key) => {
        if (hasBalance) {
          sendShare(Number(key));
        } else {
          hapticSelection();
          form.setDollars(key);
        }
      }}
      onRefresh={() => {
        hapticSelection();
        refresh();
      }}
      onSwapSides={handleSwapSides}
      onTurnUnit={form.hasDollars ? changeUnit : undefined}
      pair={formPair}
      pay={viewOf("from", isExactReceipt ? payUnits : typedUnits, payUsd)}
      quickAmount={quickAmount}
      quickAmounts={quickAmounts}
      rate={offers.rate}
      receive={viewOf(
        "to",
        isExactReceipt ? typedUnits : receiveUnits,
        receiveUsd
      )}
      recipient={hasOtherRecipient ? contact : null}
      recipientAddress={contactWallet}
      unit={unit}
    >
      {notice ? (
        // The room of the three rows it stands in for.
        <div className="motion-fade-in flex min-h-21 flex-col justify-center">
          {notice}
        </div>
      ) : (
        <BridgeDetails
          cost={cost}
          costParts={offers.costParts}
          isExactReceipt={isExactReceipt}
          isWaiting={isEstimate}
          offers={offers.offers}
          onSelectOffer={setPickedRoute}
          payDecimals={fromDecimals}
          paySymbol={from.token?.symbol ?? ""}
          quote={offers.shownQuote}
          receiveSymbol={to.token?.symbol ?? ""}
          topUp={
            canTopUp &&
            offers.takesTopUp &&
            payUsd !== null &&
            payUsd >= TOP_UP_FROM_USD
              ? {
                  isIncluded: isWaiting || Boolean(quote?.gasTopUp),
                  isOn: isTopUpOn,
                  onChange: setIsTopUpOn,
                  symbol: to.chain.nativeToken?.symbol ?? "",
                  usd: TOP_UP_USD
                }
              : null
          }
        />
      )}
    </BridgeForm>
  );

  const shownDraft = run?.draft ?? (isReviewing ? draft : null);
  /** What a sent transfer took, from what was written down with it. */
  const keptCost = shownDraft
    ? Math.max(
        0,
        (shownDraft.from.usd ?? 0) -
          (shownDraft.gasTopUp?.usd ?? 0) -
          arrivalsOf(shownDraft).reduce((sum, { usd }) => sum + (usd ?? 0), 0)
      )
    : 0;
  const secondClass = "min-w-0 flex-1";
  const requestTo =
    to.chain.id === LENS_CHAIN_ID ? (ownAccount?.account ?? owner) : owner;

  return (
    <>
      {headerSlot
        ? createPortal(
            <BridgePageActions
              link={
                isGas
                  ? buildGasLink({ from: gas.from, ...gas.selection })
                  : buildBridgeLink({ entry, pair: formPair })
              }
              onOpenHistory={() => setDialog("history")}
              requestLink={
                requestTo && !isGas
                  ? buildBridgeLink({
                      entry,
                      pair: formPair,
                      recipient: requestTo
                    })
                  : null
              }
              text={
                isGas
                  ? buildGasInviteText(gas.count)
                  : buildBridgeInviteText(formPair, entry)
              }
              underWay={mine.filter(({ state }) => state === "PENDING").length}
            />,
            headerSlot
          )
        : null}

      <BridgeActivity
        onOpen={openRecord}
        records={mine.filter(({ id }) => id !== run?.id)}
      />

      <section
        className={cn(
          SURFACE_CARD_CLASS,
          "scroll-mt-16 p-4 outline-none sm:p-5"
        )}
        ref={cardRef}
        tabIndex={-1}
      >
        {shownDraft ? (
          <BridgeJourney
            cost={
              run
                ? // What came back, or never left, has cost no more than its fee.
                  run.stage !== "failed" &&
                  run.stage !== "refunded" &&
                  shownDraft.from.usd !== null &&
                  shownDraft.to.usd !== null
                  ? {
                      percent: (keptCost / shownDraft.from.usd) * 100,
                      usd: keptCost
                    }
                  : null
                : value
            }
            draft={shownDraft}
            hasOtherRecipient={
              !isSameWallet(shownDraft.recipient, shownDraft.owner)
            }
            isStalled={isStalled}
            onBack={run ? (isLookingBack ? leaveRun : undefined) : closeReview}
            run={run}
          >
            {run ? null : reviewNotice}
          </BridgeJourney>
        ) : (
          <>
            <BridgeTabs
              hasOwnSettings={!isDefaultSettings(settings)}
              mode={isGas ? "gas" : "exchange"}
              onModeChange={changeMode}
              onOpenSettings={() => setDialog("settings")}
            />
            {isGas ? gasForm : pairForm}
          </>
        )}

        <BridgeDock>
          {run?.stage === "wallet" ? (
            <Button className="w-full" loading size="lg">
              {t("lifi.stepSign")}
            </Button>
          ) : run?.stage === "moving" ? (
            <Button className="w-full" onClick={startOver} outline size="lg">
              {t("lifi.newTransfer")}
            </Button>
          ) : run ? (
            <>
              <Button
                className={secondClass}
                onClick={
                  isLookingBack && shownRecord
                    ? () => repeat(shownRecord)
                    : startOver
                }
                outline
                size="lg"
              >
                {isLookingBack && shownRecord
                  ? t("lifi.repeat")
                  : t("lifi.newTransfer")}
              </Button>
              {run.stage === "arrived" ? (
                <Button
                  className={secondClass}
                  icon={<ArrowUpOnSquareIcon className="size-icon-sm" />}
                  onClick={() => setDialog("share")}
                  size="lg"
                >
                  {t("stock.whatIf.share")}
                </Button>
              ) : isLookingBack ? null : (
                <Button
                  className={secondClass}
                  onClick={() => {
                    if (shownRecord) {
                      repeat(shownRecord);
                    } else {
                      dismiss();
                      refresh();
                    }
                  }}
                  size="lg"
                >
                  {t("lifi.tryAgain")}
                </Button>
              )}
            </>
          ) : shownDraft ? (
            <Button
              className="w-full"
              disabled={isLensOnly || (needsConsent && !hasConsent)}
              loading={isWaiting || isUnchecked}
              onClick={() => void handleConfirm()}
              size="lg"
            >
              {isSwap
                ? t("lifi.startSwap")
                : formatTranslation(t("lifi.startBridge"), {
                    amount: formatAssetAmount(
                      BigInt(shownDraft.from.amount),
                      shownDraft.from.decimals,
                      locale
                    ),
                    symbol: shownDraft.from.symbol
                  })}
            </Button>
          ) : (
            <Button
              className="w-full"
              disabled={formAction.isDisabled}
              loading={formAction.isLoading}
              onClick={formAction.onClick}
              size="lg"
            >
              {formAction.label}
            </Button>
          )}
        </BridgeDock>
      </section>

      {shownDraft || isGas ? null : (
        <SupportedNetworks
          chains={chains}
          onSelect={handleSelectNetwork}
          selectedChainId={to.chain.id}
        />
      )}

      <Suspense fallback={null}>
        <DialogPresence>
          {dialog === "from" || dialog === "to" ? (
            <AssetPicker
              account={owner}
              asset={isGas ? gas.from : dialog === "from" ? from : to}
              chains={
                isGas
                  ? chains.filter(({ id }) => isGasZipDepositChain(id))
                  : chains
              }
              hideBalances={settings.hideBalances}
              hideDust={settings.hideDust}
              isCoinOnly={isGas}
              isDown={isGas ? lists.isGasZipDown : lists.isDown}
              lifiChainIds={lifiChainIds}
              onClose={closeDialog}
              onPick={(asset) => {
                setPickedRoute(null);
                form.pick(dialog, asset);
                closeDialog();
              }}
              onRetry={lists.retry}
              onTogglePin={(chainId) =>
                setPinnedChains((current) =>
                  current.includes(chainId)
                    ? current.filter((id) => id !== chainId)
                    : [chainId, ...current]
                )
              }
              pinnedIds={pinnedChains}
              recent={dialog === "to" && !isGas ? recentlyReceived() : []}
              side={dialog}
            />
          ) : null}
        </DialogPresence>

        <DialogPresence>
          {dialog === "settings" ? (
            <BridgeSettingsModal
              onChange={(patch) => {
                setPickedRoute(null);
                setSettings((current) => ({ ...current, ...patch }));
              }}
              onClose={closeDialog}
              settings={settings}
            />
          ) : null}
        </DialogPresence>

        <DialogPresence>
          {dialog === "recipient" ? (
            <RecipientSheet
              chainId={isGas ? null : to.chain.id}
              chainName={isGas ? t("lifi.gasTab") : to.chain.name}
              onClose={closeDialog}
              onPick={setContact}
              ownAccount={
                to.chain.id === LENS_CHAIN_ID && !isGas ? ownAccount : null
              }
              ownWallet={owner}
              picked={hasOtherRecipient ? contact : null}
              tokens={[from.token?.address, to.token?.address]}
            />
          ) : null}
        </DialogPresence>

        <DialogPresence>
          {dialog === "history" ? (
            <BridgeHistory
              onClose={closeDialog}
              onOpen={openRecord}
              records={mine}
            />
          ) : null}
        </DialogPresence>

        {run?.stage === "arrived" ? (
          <BridgeShareDialog
            onClose={closeDialog}
            open={dialog === "share"}
            run={run}
          />
        ) : null}
      </Suspense>
    </>
  );
};

export default BridgePanel;
