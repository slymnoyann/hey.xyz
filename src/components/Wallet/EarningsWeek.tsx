import { type CSSProperties, useMemo, useState } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import RollingNumber from "@/components/Shared/UI/RollingNumber";
import { earningsDayName } from "@/components/Wallet/earningsDayName";
import { usePaymentCount } from "@/components/Wallet/usePaymentCount";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import { formatGhoFigure } from "@/helpers/formatGhoFigure";
import { hapticSelection } from "@/helpers/haptics";
import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import {
  type EarningsDay,
  lastEarningsDays,
  sumEarnings
} from "@/helpers/walletActivity/earningsByDay";
import { useLocale } from "@/hooks/useLocale";
import "@/components/Wallet/wallet.css";

const DAYS = 7;
const PLOT_CLASS = "flex h-18 items-stretch border-border-default border-b";
/** Room enough to be seen as a bar, however small the day was. */
const LEAST_PERCENT = 6;

/** How high the day stands beside the best one of the week. */
const heightOf = (day: EarningsDay, best: bigint): number =>
  day.totalWei === 0n
    ? 0
    : Math.max(LEAST_PERCENT, Number((day.totalWei * 1000n) / best) / 10);

interface EarningsWeekProps {
  days: readonly EarningsDay[];
  isPending: boolean;
  /** Could not be read, which is not the same as nothing. */
  isUnknown: boolean;
}

/**
 * The last seven days as seven bars. Pointed at or tapped, a day says its date
 * and its figure in the line above; the list below has every one of them.
 */
const EarningsWeek = ({ days, isPending, isUnknown }: EarningsWeekProps) => {
  const { locale, t } = useLocale();
  const countPayments = usePaymentCount();
  const [chosen, setChosen] = useState<number | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const week = useMemo(() => lastEarningsDays(days, DAYS), [days]);
  const weekday = useMemo(
    () =>
      new Intl.DateTimeFormat(resolveLocaleTag(locale), {
        // A Tamil weekday cut short is still wider than its column.
        weekday: locale === "ta" ? "narrow" : "short"
      }),
    [locale]
  );
  const best = week.reduce(
    (most, { totalWei }) => (totalWei > most ? totalWei : most),
    1n
  );
  const active = pointed ?? chosen;
  const shown = active === null ? week : [week[active]];
  const count = shown.reduce((sum, { items }) => sum + items.length, 0);

  return (
    <div className="mt-4">
      <div className="flex min-h-10 items-start justify-between gap-3">
        <div className="min-w-0 text-sm text-text-secondary leading-snug">
          <p className="font-semibold text-text-primary">
            {active === null
              ? t("wallet.lastWeek")
              : earningsDayName(week[active].start, locale)}
          </p>
          {isPending ? (
            <Skeleton className="mt-1 h-3 w-16 rounded" />
          ) : (
            <p>{isUnknown ? "–" : countPayments(count)}</p>
          )}
        </div>
        <div className="shrink-0 font-semibold text-lg text-text-primary leading-snug">
          {isPending ? (
            <Skeleton className="mt-1 h-4 w-24 rounded" />
          ) : (
            <span className="stock-amount">
              <RollingNumber
                text={
                  isUnknown ? "–" : formatGhoFigure(sumEarnings(shown), locale)
                }
              />{" "}
              <span className="text-sm">{NATIVE_TOKEN_SYMBOL}</span>
            </span>
          )}
        </div>
      </div>
      <div
        aria-busy={isPending || undefined}
        className="mt-2"
        onPointerLeave={() => setPointed(null)}
      >
        <div className={PLOT_CLASS}>
          {week.map((day, index) => (
            <button
              aria-label={`${earningsDayName(day.start, locale)}: ${formatGhoFigure(day.totalWei, locale)} ${NATIVE_TOKEN_SYMBOL}, ${countPayments(day.items.length)}`}
              aria-pressed={chosen === index}
              className="group flex flex-1 cursor-pointer items-end justify-center outline-none"
              disabled={isPending || isUnknown}
              key={day.start}
              onClick={() => {
                hapticSelection();
                setPointed(null);
                setChosen((current) => (current === index ? null : index));
              }}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  setPointed(index);
                }
              }}
              type="button"
            >
              {isPending || isUnknown ? null : day.totalWei === 0n ? (
                // A day without a payment is a day all the same.
                <span className="h-0.5 w-5 rounded-full bg-border-strong" />
              ) : (
                <span
                  className={cn(
                    "wallet-bar w-5 rounded-t-[4px] bg-success-500 transition-opacity duration-150 ease-standard group-focus-visible:ring-2 group-focus-visible:ring-text-primary",
                    active !== null && active !== index && "opacity-35"
                  )}
                  style={
                    {
                      "--wallet-day": index,
                      height: `${heightOf(day, best)}%`
                    } as CSSProperties
                  }
                />
              )}
            </button>
          ))}
        </div>
        <div aria-hidden className="mt-1.5 flex">
          {week.map(({ start }, index) => (
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-center text-xs leading-tight transition-colors duration-150 ease-standard",
                active === index
                  ? "font-semibold text-text-primary"
                  : "text-text-tertiary"
              )}
              key={start}
            >
              {weekday.format(start)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default EarningsWeek;
