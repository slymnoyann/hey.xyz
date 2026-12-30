import { ArrowUturnLeftIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import SuccessCheck from "@/components/Shared/Transitions/SuccessCheck";
import RollingNumber from "@/components/Shared/UI/RollingNumber";
import {
  BRIDGE_NETWORK_COLORS,
  NEUTRAL_NETWORK_COLOR
} from "@/data/bridgeNetworkColors";
import {
  formatAboutUsd,
  formatAssetAmount,
  formatBridgeClock,
  formatBridgeTime
} from "@/helpers/bridge/format";
import type { BridgeLeg } from "@/helpers/bridge/transferRecord";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { LegMark, NetworkMark } from "./BridgeAssets";
import type { BridgeStage } from "./useBridgeTransfer";
import "@/components/Shared/MoneySheet/money.css";
import "./bridge.css";

export type BridgeRouteStage = BridgeStage | "review";

export const networkColor = (chainId: number): string =>
  BRIDGE_NETWORK_COLORS[chainId] ?? NEUTRAL_NETWORK_COLOR;

/** Seconds since the money left, for as long as someone is waiting for it. */
export const BridgeClock = ({ since }: { since: number }) => {
  const [seconds, setSeconds] = useState(() => (Date.now() - since) / 1000);

  useEffect(() => {
    const timer = window.setInterval(
      () => setSeconds((Date.now() - since) / 1000),
      1000
    );

    return () => window.clearInterval(timer);
  }, [since]);

  return <span aria-hidden>{formatBridgeClock(seconds)}</span>;
};

const RouteEnd = ({
  badge,
  isQuiet = false,
  leg,
  prefix = "",
  side
}: {
  badge?: ReactNode;
  /** The figure is not certain, or not there. */
  isQuiet?: boolean;
  leg: BridgeLeg;
  prefix?: string;
  side: "from" | "to";
}) => {
  const { locale } = useLocale();
  const amount = `${prefix}${formatAssetAmount(BigInt(leg.amount), leg.decimals, locale)}`;

  return (
    <div
      className="flex min-w-0 flex-col items-center text-center"
      data-bridge-end={side}
      style={{ "--bridge-end": networkColor(leg.chainId) } as CSSProperties}
    >
      {/* Above the figures: it flies over them on its way here. */}
      <span className="relative z-local" data-bridge-mark={side}>
        <span aria-hidden className="bridge-halo" />
        <span className="bridge-mark relative block">
          <LegMark badgeClassName="size-7 ring-[3px]" leg={leg} size="xl" />
        </span>
        {badge}
      </span>
      {/* A room of its own, so a long figure gets smaller and never wraps. */}
      <span className="money-amount-room motion-fade-in mt-4 flex h-8 w-full items-center justify-center">
        <span
          className={cn(
            "money-amount font-bold tabular-nums tracking-tight transition-opacity duration-300 ease-standard",
            isQuiet && "opacity-60"
          )}
          style={
            {
              "--amount-length": amount.length,
              "--amount-size": "1.5rem"
            } as CSSProperties
          }
        >
          <RollingNumber text={amount} />
        </span>
      </span>
      <span className="motion-fade-in max-w-full truncate font-semibold text-sm text-text-primary">
        {leg.symbol}
      </span>
      <span className="motion-fade-in max-w-full truncate text-text-secondary text-xs">
        {leg.chainName}
      </span>
      <span className="motion-fade-in h-4 max-w-full truncate text-text-secondary text-xs tabular-nums">
        {leg.usd === null ? null : formatAboutUsd(leg.usd, locale)}
      </span>
    </div>
  );
};

/** More than this many are a number, not marks. */
const MOSAIC_MARKS = 4;

/** Where one deposit goes when it goes to several networks, as one mark. */
export const NetworkMosaic = ({
  legs,
  size = "lg"
}: {
  legs: readonly BridgeLeg[];
  size?: "lg" | "sm";
}) => {
  // Too small to be read, a number would only be a smudge.
  const hasMore = size === "lg" && legs.length > MOSAIC_MARKS;
  const shown = legs.slice(0, hasMore ? MOSAIC_MARKS - 1 : MOSAIC_MARKS);
  const markClass = size === "lg" ? "size-9.5" : "size-3.75";

  return (
    <span
      className={cn(
        "flex flex-wrap content-center items-center justify-center",
        size === "lg" ? "size-20 gap-1" : "size-8 gap-0.5"
      )}
    >
      {shown.map(({ chainId, chainLogo, chainName }) => (
        <span
          className="flex"
          data-bridge-mark={size === "lg" ? `net-${chainId}` : undefined}
          key={chainId}
        >
          <NetworkMark
            className={cn(
              "ring-1 ring-black/8 dark:ring-white/12",
              // Two of them have the room of four.
              size === "lg" && legs.length < 3 ? "size-9.5" : markClass
            )}
            logoURI={chainLogo}
            name={chainName}
            seed={String(chainId)}
          />
        </span>
      ))}
      {hasMore ? (
        <span
          className={cn(
            "flex items-center justify-center rounded-full bg-surface-inset font-semibold text-text-secondary text-xs tabular-nums dark:bg-fill-control",
            markClass
          )}
        >
          {`+${legs.length - shown.length}`}
        </span>
      ) : null}
    </span>
  );
};

const NetworksEnd = ({
  badge,
  isQuiet,
  legs
}: {
  badge?: ReactNode;
  isQuiet: boolean;
  legs: readonly BridgeLeg[];
}) => {
  const { locale, t } = useLocale();
  const total = legs.reduce((sum, { usd }) => sum + (usd ?? 0), 0);
  const amount = formatAboutUsd(total, locale).replace("≈ ", "≈");

  return (
    <div
      className="flex min-w-0 flex-col items-center text-center"
      data-bridge-end="to"
      style={{ "--bridge-end": networkColor(legs[0].chainId) } as CSSProperties}
    >
      <span className="relative z-local">
        <span aria-hidden className="bridge-halo" />
        <span className="bridge-mark relative block">
          <NetworkMosaic legs={legs} />
        </span>
        {badge}
      </span>
      <span className="money-amount-room motion-fade-in mt-4 flex h-8 w-full items-center justify-center">
        <span
          className={cn(
            "money-amount font-bold tabular-nums tracking-tight transition-opacity duration-300 ease-standard",
            isQuiet && "opacity-60"
          )}
          style={
            {
              "--amount-length": amount.length,
              "--amount-size": "1.5rem"
            } as CSSProperties
          }
        >
          <RollingNumber text={amount} />
        </span>
      </span>
      <span className="motion-fade-in max-w-full truncate font-semibold text-sm text-text-primary">
        {formatTranslation(t("lifi.networkCount"), { count: legs.length })}
      </span>
      <span className="motion-fade-in max-w-full truncate text-text-secondary text-xs">
        {formatTranslation(t("lifi.gasForEach"), {
          amount: formatAboutUsd(total / legs.length, locale)
        })}
      </span>
      <span className="h-4" />
    </div>
  );
};

const END_BADGE_CLASS =
  "money-badge-in absolute -top-0.5 -right-1 flex size-7 items-center justify-center rounded-full text-white ring-[3px] ring-surface-raised";

/**
 * From here to there. The same drawing stays on screen from the last look at a
 * transfer until the money has landed, and only what happens on it changes.
 */
const BridgeRoute = ({
  from,
  isExact,
  others = [],
  seconds,
  sentAt,
  stage,
  step = null,
  to,
  tookSeconds
}: {
  from: BridgeLeg;
  isExact: boolean;
  /** The other networks of a deposit that is split between several. */
  others?: readonly BridgeLeg[];
  /** How long it should take. */
  seconds: number | null;
  sentAt: number | null;
  stage: BridgeRouteStage;
  /** Which of the wallet's two questions this is, where there are two. */
  step?: string | null;
  to: BridgeLeg;
  tookSeconds: number | null;
}) => {
  const { locale } = useLocale();
  const isBack = stage === "failed" || stage === "refunded";
  const time =
    stage === "moving" && sentAt !== null ? (
      <BridgeClock since={sentAt} />
    ) : stage === "arrived" ? (
      tookSeconds === null ? null : (
        formatBridgeTime(tookSeconds, locale)
      )
    ) : isBack || stage === "stale" ? null : (
      (step ??
      (seconds === null ? null : `~${formatBridgeTime(seconds, locale)}`))
    );

  const arrivedBadge =
    stage === "arrived" ? (
      <span className={cn(END_BADGE_CLASS, "bg-success-500")}>
        <SuccessCheck show />
      </span>
    ) : null;

  return (
    <div
      className="relative grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_minmax(0,8rem)] sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_minmax(0,12rem)]"
      data-bridge-stage={stage}
      style={
        {
          "--bridge-from": networkColor(from.chainId),
          "--bridge-to": networkColor(to.chainId)
        } as CSSProperties
      }
    >
      <RouteEnd
        badge={
          stage === "refunded" ? (
            <span className={cn(END_BADGE_CLASS, "bg-warning-600")}>
              <ArrowUturnLeftIcon
                aria-hidden
                className="size-icon-2xs"
                strokeWidth={3}
              />
            </span>
          ) : null
        }
        leg={from}
        side="from"
      />
      {/* From mark to mark, whatever the room between the two columns. */}
      <div className="absolute inset-x-[calc(4rem+3.25rem)] top-9.5 sm:inset-x-[calc(6rem+3.25rem)]">
        <div aria-hidden className="bridge-line">
          <span className="bridge-light" />
        </div>
        <span
          className={cn(
            // Up to the logos: a short way must not cut a long word.
            "motion-fade-in absolute -inset-x-3 bottom-3 truncate text-center tabular-nums",
            // The stopwatch has stopped: this is the figure to remember.
            stage === "arrived"
              ? "font-bold text-lg text-text-primary"
              : "font-semibold text-text-secondary text-xs"
          )}
          key={stage}
        >
          {time}
        </span>
        {isBack ? (
          <span className="money-badge-in absolute top-1/2 left-1/2 -mt-3 -ml-3 flex size-6 items-center justify-center rounded-full bg-danger-600 text-white ring-[3px] ring-surface-raised">
            <XMarkIcon aria-hidden className="size-icon-xs" strokeWidth={2.5} />
          </span>
        ) : null}
      </div>
      <span />
      {others.length > 0 ? (
        <NetworksEnd
          badge={
            // Off the corner: there is a mark in it that is not to be covered.
            stage === "arrived" ? (
              <span
                className={cn(
                  END_BADGE_CLASS,
                  "-top-3 -right-3.5 bg-success-500"
                )}
              >
                <SuccessCheck show />
              </span>
            ) : null
          }
          isQuiet={stage !== "arrived" && stage !== "review"}
          legs={[to, ...others]}
        />
      ) : (
        <RouteEnd
          badge={arrivedBadge}
          isQuiet={stage !== "arrived" && stage !== "review"}
          leg={to}
          prefix={isExact ? "" : "≈"}
          side="to"
        />
      )}
    </div>
  );
};

export default BridgeRoute;
