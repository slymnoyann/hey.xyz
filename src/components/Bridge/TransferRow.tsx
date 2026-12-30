import {
  ArrowRightIcon,
  ArrowUturnLeftIcon,
  CheckIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import type { CSSProperties } from "react";
import { shortNetworkName } from "@/helpers/bridge/assets";
import { formatBridgeTime, formatListAmount } from "@/helpers/bridge/format";
import {
  arrivalsOf,
  type BridgeLeg,
  type BridgeRecord,
  type BridgeTransferState
} from "@/helpers/bridge/transferRecord";
import cn from "@/helpers/cn";
import { formatClockTime } from "@/helpers/datetime/formatClockTime";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { Locale } from "@/i18n/types";
import { LegMark } from "./BridgeAssets";
import { BridgeClock, NetworkMosaic, networkColor } from "./BridgeRoute";
import { shortAddress } from "./RecipientChip";

export const STATE_LABELS: Record<BridgeTransferState, TranslationKey> = {
  DONE: "lifi.statusCompleted",
  FAILED: "lifi.stateFailed",
  PENDING: "lifi.statusPending",
  REFUNDED: "lifi.stateRefunded",
  STALE: "lifi.stateStale"
};

const STATE_TONES: Record<BridgeTransferState, string> = {
  DONE: "text-success-text",
  FAILED: "text-danger-text",
  PENDING: "text-brand-text",
  REFUNDED: "text-warning-text",
  STALE: "text-text-secondary"
};

const BADGE_CLASS = "size-4 ring-2";

const StateMark = ({ state }: { state: BridgeTransferState }) => {
  if (state === "PENDING" || state === "STALE") {
    return null;
  }

  const Icon =
    state === "DONE"
      ? CheckIcon
      : state === "REFUNDED"
        ? ArrowUturnLeftIcon
        : XMarkIcon;

  return (
    <Icon aria-hidden className="size-icon-xs shrink-0" strokeWidth={2.5} />
  );
};

const amountOf = (leg: BridgeLeg, locale: Locale) =>
  formatListAmount(BigInt(leg.amount), leg.decimals, locale);

/** One sent transfer in a line: what went where, and how it stands. */
const TransferRow = ({
  className,
  isNews = false,
  onClick,
  record
}: {
  className?: string;
  /** On its own rather than in a list: how it stands comes first, then where. */
  isNews?: boolean;
  onClick: () => void;
  record: BridgeRecord;
}) => {
  const { locale, t } = useLocale();
  const {
    from,
    others = [],
    person,
    recipient,
    sentAt,
    state,
    to,
    tookSeconds
  } = record;
  const isOwn = recipient.toLowerCase() === record.owner.toLowerCase();
  const place =
    from.chainId === to.chainId
      ? from.chainName
      : `${from.chainName} → ${arrivalsOf(record)
          .map(({ chainName }) => shortNetworkName(chainName))
          .join(", ")}`;
  const label = (
    <span
      className={cn(
        "flex shrink-0 items-center gap-1 font-semibold",
        STATE_TONES[state]
      )}
    >
      <StateMark state={state} />
      {t(STATE_LABELS[state])}
    </span>
  );
  const time =
    state === "PENDING" ? (
      <BridgeClock since={sentAt} />
    ) : isNews && state === "DONE" && tookSeconds !== null ? (
      formatBridgeTime(tookSeconds, locale)
    ) : (
      formatClockTime(new Date(sentAt).toISOString(), locale)
    );
  const where = isOwn
    ? place
    : `${place} · ${person?.name ?? shortAddress(recipient)}`;

  return (
    <button
      className={cn(
        "flex min-h-16 w-full items-center gap-3 text-left transition-colors duration-150 ease-standard hover:bg-surface-hover",
        FOCUS_RING_CLASS,
        className
      )}
      onClick={onClick}
      type="button"
    >
      {/* As wide as the widest of them, so the words stand in one line. */}
      <span aria-hidden className="flex w-16.5 shrink-0">
        <span className="relative shrink-0">
          <LegMark badgeClassName={BADGE_CLASS} leg={from} size="md" />
        </span>
        {others.length > 0 ? (
          <span className="ml-0.5 flex">
            <NetworkMosaic legs={arrivalsOf(record)} size="sm" />
          </span>
        ) : (
          <span className="relative -ml-1.5 shrink-0">
            <LegMark badgeClassName={BADGE_CLASS} leg={to} size="md" />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1 text-text-secondary text-xs tabular-nums">
        <span className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-1 font-semibold text-sm text-text-primary">
            <span className="truncate">
              {amountOf(from, locale)}
              {/* One coin on both sides is named once. */}
              {from.symbol === to.symbol && others.length === 0
                ? null
                : ` ${from.symbol}`}
            </span>
            <ArrowRightIcon
              aria-hidden
              className="size-icon-2xs shrink-0 text-text-tertiary"
            />
            <span className="truncate">
              {others.length > 0
                ? formatTranslation(t("lifi.networkCount"), {
                    count: others.length + 1
                  })
                : `${amountOf(to, locale)} ${to.symbol}`}
            </span>
          </span>
          {isNews ? null : <span className="shrink-0">{time}</span>}
        </span>
        {isNews ? (
          <span className="motion-fade-in flex items-center gap-1" key={state}>
            {label}
            <span aria-hidden>·</span>
            <span className="shrink-0">{time}</span>
            <span aria-hidden>·</span>
            <span className="truncate">{where}</span>
          </span>
        ) : (
          <span className="flex items-center justify-between gap-3">
            <span className="truncate">{where}</span>
            {label}
          </span>
        )}
      </span>
    </button>
  );
};

/** The colours of the way, for the light that runs along it. */
export const wayColors = ({ from, to }: BridgeRecord): CSSProperties =>
  ({
    "--bridge-from": networkColor(from.chainId),
    "--bridge-to": networkColor(to.chainId)
  }) as CSSProperties;

export default TransferRow;
