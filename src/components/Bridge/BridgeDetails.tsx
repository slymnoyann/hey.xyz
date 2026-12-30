import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { lazy, type ReactNode, Suspense } from "react";
import { SheetDetailRow } from "@/components/Shared/MoneySheet/AmountParts";
import type { BridgeValue } from "@/helpers/bridge/cost";
import {
  formatAboutUsd,
  formatAssetAmount,
  formatBridgeTime
} from "@/helpers/bridge/format";
import { type BridgeQuote, tagBridgeQuotes } from "@/helpers/bridge/quotes";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { AssetMark } from "./BridgeAssets";
import BridgeCostLabel, { type ShownCost } from "./BridgeCostLabel";
import type { GasTopUpOffer } from "./TopUpRow";

/** Its switch brings a library along, and few ever see it. */
const TopUpRow = lazy(() => import("./TopUpRow"));

const VALUE_CLASS = "min-w-0 truncate font-medium text-text-primary";
/** The last answer, while the next one is on its way. */
const WAITING_CLASS =
  "transition-opacity duration-150 ease-standard aria-busy:opacity-50";

/** A row that opens onto what is behind its figure. */
const FoldingRow = ({
  children,
  isWaiting,
  label,
  touchClassName,
  value
}: {
  children: ReactNode;
  isWaiting: boolean;
  label: string;
  /** Room to touch beyond its line, on the side where nothing else is. */
  touchClassName: string;
  value: ReactNode;
}) => (
  <details className="money-details group/fold">
    <summary
      className={cn(
        "relative cursor-pointer list-none rounded-control before:absolute before:inset-x-0 before:content-[''] [&::-webkit-details-marker]:hidden",
        touchClassName,
        FOCUS_RING_CLASS
      )}
      onClick={hapticSelection}
    >
      {/* The arrow stands by the name: at the other end it would push this
          figure out of line with the others. */}
      <SheetDetailRow
        label={
          <span className="flex items-center gap-1">
            {label}
            <ChevronDownIcon
              aria-hidden
              className="motion-fade-in size-icon-2xs shrink-0 transition-transform duration-200 ease-standard group-open/fold:rotate-180"
              strokeWidth={2}
            />
          </span>
        }
      >
        <span aria-busy={isWaiting} className={cn(VALUE_CLASS, WAITING_CLASS)}>
          {value}
        </span>
      </SheetDetailRow>
    </summary>
    {children}
  </details>
);

const PlainRow = ({
  isWaiting,
  label,
  value
}: {
  isWaiting: boolean;
  label: string;
  value: ReactNode;
}) => (
  <SheetDetailRow label={label}>
    <span aria-busy={isWaiting} className={cn(VALUE_CLASS, WAITING_CLASS)}>
      {value}
    </span>
  </SheetDetailRow>
);

/** What the cost is made of, as far as anyone has said. */
const CostRow = ({
  cost,
  isWaiting,
  parts
}: {
  cost: ShownCost | null;
  isWaiting: boolean;
  parts: BridgeValue["parts"] | null;
}) => {
  const { locale, t } = useLocale();
  const known = parts
    ? [
        { label: t("lifi.costCarrier"), usd: parts.carrierUsd },
        { label: t("lifi.costPrice"), usd: parts.priceUsd },
        { label: t("lifi.costMixed"), usd: parts.mixedUsd },
        { label: t("lifi.costNetwork"), usd: parts.networkUsd }
      ].filter(
        (part): part is { label: string; usd: number } =>
          // Less than that is a rounding and no part of anything.
          part.usd !== null && part.usd >= 0.0005
      )
    : [];

  if (known.length === 0) {
    return (
      <PlainRow
        isWaiting={isWaiting}
        label={t("lifi.cost")}
        value={<BridgeCostLabel cost={cost} />}
      />
    );
  }

  return (
    <FoldingRow
      isWaiting={isWaiting}
      label={t("lifi.cost")}
      touchClassName="before:-top-3 before:bottom-0"
      value={<BridgeCostLabel cost={cost} />}
    >
      <dl className="mx-3.25 mb-1.5 space-y-1.5 border-border-default border-l pt-1 pb-0.5 pl-3 text-xs tabular-nums">
        {known.map(({ label, usd }) => (
          <div className="flex justify-between gap-3" key={label}>
            <dt className="text-text-secondary">{label}</dt>
            <dd className="text-text-primary">{formatAboutUsd(usd, locale)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-3">
          <dt className="text-text-secondary">{t("lifi.heyFee")}</dt>
          <dd className="font-medium text-success-text">{t("lifi.feeFree")}</dd>
        </div>
      </dl>
    </FoldingRow>
  );
};

const Tag = ({ children }: { children: ReactNode }) => (
  <span className="shrink-0 rounded-full bg-brand-500/10 px-1.5 font-semibold text-brand-text text-xs">
    {children}
  </span>
);

export interface OfferLine {
  /** What it costs, all in, or null where nobody can say. */
  costUsd: number | null;
  quote: BridgeQuote;
}

/** Who carries it. With more than one offer the row opens onto the others. */
const RouteRow = ({
  isExactReceipt,
  isWaiting,
  offers,
  onSelect,
  paySymbol,
  payDecimals,
  quote,
  receiveSymbol
}: {
  /** What arrives is fixed, so the offers differ in what they ask for it. */
  isExactReceipt: boolean;
  isWaiting: boolean;
  offers: OfferLine[];
  onSelect: (id: string) => void;
  payDecimals: number;
  paySymbol: string;
  quote: BridgeQuote | null;
  receiveSymbol: string;
}) => {
  const { locale, t } = useLocale();
  const best = offers[0]?.quote.id;
  const { cheapest, fastest } = tagBridgeQuotes(
    offers.map((offer) => offer.quote),
    isExactReceipt
  );

  if (offers.length < 2 || !quote) {
    return (
      <PlainRow
        isWaiting={isWaiting}
        label={t("lifi.route")}
        value={quote?.viaLabel ?? "—"}
      />
    );
  }

  return (
    <FoldingRow
      isWaiting={isWaiting}
      label={t("lifi.route")}
      touchClassName="before:top-0 before:-bottom-3"
      value={`${quote.viaLabel} · ${
        quote.id === best
          ? formatTranslation(t("lifi.bestOf"), { count: offers.length })
          : t("lifi.yourPick")
      }`}
    >
      <ul className="space-y-1.5 pt-1.5 pb-1">
        {offers.map(({ costUsd, quote: option }) => {
          const isPicked = option.id === quote.id;
          const tags = [
            option.id === cheapest ? t("lifi.tagCheapest") : null,
            option.id === fastest ? t("lifi.routeFast") : null
          ].filter((tag): tag is string => tag !== null);

          return (
            <li key={option.id}>
              <button
                aria-pressed={isPicked}
                className={cn(
                  "flex min-h-14 w-full items-center gap-2.5 rounded-control px-3.25 py-2 text-left text-xs tabular-nums ring-1 ring-inset transition-[background-color,box-shadow] duration-150 ease-standard",
                  isPicked
                    ? "bg-brand-500/8 ring-brand-500/30"
                    : "ring-border-subtle hover:bg-surface-hover",
                  FOCUS_RING_CLASS
                )}
                onClick={() => {
                  hapticSelection();
                  onSelect(option.id);
                }}
                type="button"
              >
                <AssetMark
                  logoURI={option.logo}
                  seed={option.id}
                  size="sm"
                  symbol={option.viaLabel}
                />
                <span className="min-w-0 flex-1 space-y-0.5">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate font-semibold text-text-primary">
                      {option.viaLabel}
                    </span>
                    {tags.map((tag) => (
                      <Tag key={tag}>{tag}</Tag>
                    ))}
                  </span>
                  <span className="block truncate text-text-secondary">
                    {option.durationSeconds === null
                      ? "—"
                      : `~${formatBridgeTime(option.durationSeconds, locale)}`}
                  </span>
                </span>
                <span className="shrink-0 space-y-0.5 text-right">
                  <span className="block font-semibold text-text-primary">
                    {isExactReceipt
                      ? `${formatAssetAmount(option.payRaw, payDecimals, locale)} ${paySymbol}`
                      : `${formatAssetAmount(option.receiveRaw, option.receiveDecimals, locale)} ${receiveSymbol}`}
                  </span>
                  <span className="block text-text-secondary">
                    {costUsd === null
                      ? null
                      : `${t("lifi.cost")} ${formatAboutUsd(costUsd, locale)}`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </FoldingRow>
  );
};

/**
 * What stands under the amounts. All of it from the start, with a dash until
 * there is an answer: nothing below moves when it comes.
 */
const BridgeDetails = ({
  cost,
  costParts,
  isExactReceipt,
  isWaiting,
  offers,
  onSelectOffer,
  payDecimals,
  paySymbol,
  quote,
  receiveSymbol,
  topUp
}: {
  /** Of the answer on screen, or of the likely one while waiting. */
  cost: ShownCost | null;
  costParts: BridgeValue["parts"] | null;
  isExactReceipt: boolean;
  isWaiting: boolean;
  offers: OfferLine[];
  onSelectOffer: (id: string) => void;
  payDecimals: number;
  paySymbol: string;
  /** The answer in use, or the last one for this pair while waiting. */
  quote: BridgeQuote | null;
  receiveSymbol: string;
  topUp: GasTopUpOffer | null;
}) => {
  const { locale, t } = useLocale();

  return (
    <>
      <PlainRow
        isWaiting={isWaiting}
        label={t("lifi.duration")}
        value={
          quote?.durationSeconds == null
            ? "—"
            : `~${formatBridgeTime(quote.durationSeconds, locale)}`
        }
      />
      <CostRow cost={cost} isWaiting={isWaiting} parts={costParts} />
      <RouteRow
        isExactReceipt={isExactReceipt}
        isWaiting={isWaiting}
        offers={offers}
        onSelect={onSelectOffer}
        payDecimals={payDecimals}
        paySymbol={paySymbol}
        quote={quote}
        receiveSymbol={receiveSymbol}
      />
      {topUp ? (
        <Suspense fallback={<div className="h-11" />}>
          <TopUpRow {...topUp} />
        </Suspense>
      ) : null}
    </>
  );
};

export default BridgeDetails;
