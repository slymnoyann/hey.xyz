import { memo, useState } from "react";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import { formatWeiAsEther } from "@/helpers/formatWeiAsEther";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { SOCIAL_PAYMENT_POST_RULE_V2_FEE_WEI } from "@/helpers/socialPaymentActionTypes";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import { getPagesShared } from "@/i18n/locales/pages/shared";
import type { Locale } from "@/i18n/types";

type Feed = "global" | "group";

const COUNTS = [1, 10, 100, 1000] as const;
const FEE = SOCIAL_PAYMENT_POST_RULE_V2_FEE_WEI;

/**
 * The same split the fee table lists, for a chosen number of actions: half to
 * the root post's author on the global feed, a third each to the author and
 * the group owner in a group, the rest to the protocol treasury.
 */
const splitFor = (feed: Feed, count: number) => {
  const total = FEE * BigInt(count);
  const author = (feed === "group" ? FEE / 3n : FEE / 2n) * BigInt(count);
  const group = feed === "group" ? (FEE / 3n) * BigInt(count) : 0n;

  return { author, group, total, treasury: total - author - group };
};

const formatAmount = (wei: bigint, locale: Locale): string => {
  const value = Number(formatWeiAsEther(wei));

  return `${formatLocaleNumber(
    value,
    { maximumFractionDigits: 4, minimumFractionDigits: value < 1 ? 2 : 0 },
    locale
  )} ${NATIVE_TOKEN_SYMBOL}`;
};

const Choice = <T extends string>({
  label,
  onChange,
  options,
  value
}: {
  label: string;
  onChange: (value: T) => void;
  options: { label: string; value: T }[];
  value: T;
}) => (
  <fieldset className="min-w-0">
    <legend className="mb-1.5 font-medium text-text-secondary text-xs">
      {label}
    </legend>
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          aria-pressed={option.value === value}
          className={cn(
            "min-h-9 rounded-full px-3 text-sm transition-colors duration-150 ease-standard",
            option.value === value
              ? "bg-brand-600 font-semibold text-white"
              : "bg-surface-inset text-text-primary hover:bg-surface-hover",
            FOCUS_RING_CLASS
          )}
          key={option.value}
          onClick={() => {
            hapticSelection();
            onChange(option.value);
          }}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  </fieldset>
);

const SocialPaymentCalculator = ({ locale }: { locale: Locale }) => {
  const shared = getPagesShared(locale);
  const [feed, setFeed] = useState<Feed>("global");
  const [count, setCount] = useState<number>(100);
  const split = splitFor(feed, count);
  const rows = [
    { label: shared.referencedAuthor, tone: "brand", value: split.author },
    ...(feed === "group"
      ? [{ label: shared.groupOwner, tone: "plain", value: split.group }]
      : []),
    { label: shared.protocolTreasury, tone: "plain", value: split.treasury }
  ];

  return (
    <section
      aria-label={shared.calcTitle}
      className={cn(SURFACE_WELL_FRAMED_CLASS, "not-prose space-y-5 p-5")}
    >
      <div>
        <p className="font-semibold text-base text-text-primary">
          {shared.calcTitle}
        </p>
        <p className="mt-0.5 text-sm text-text-secondary">{shared.calcIntro}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Choice<Feed>
          label={shared.calcFeed}
          onChange={setFeed}
          options={[
            { label: shared.globalFeed, value: "global" },
            { label: shared.groupFeed, value: "group" }
          ]}
          value={feed}
        />
        <Choice<string>
          label={shared.calcCount}
          onChange={(value) => setCount(Number(value))}
          options={COUNTS.map((option) => ({
            label: formatLocaleNumber(option, {}, locale),
            value: String(option)
          }))}
          value={String(count)}
        />
      </div>

      <div aria-live="polite" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 border-border-default border-b pb-3">
          <span className="text-sm text-text-secondary">{shared.calcPaid}</span>
          <span className="font-semibold text-lg text-text-primary tabular-nums">
            {formatAmount(split.total, locale)}
          </span>
        </div>
        {/* One bar, three shares: the split is easier to see than to read. */}
        <div
          aria-hidden
          className="flex h-2.5 overflow-hidden rounded-full bg-surface-inset"
        >
          {rows.map((row) => (
            <span
              className={cn(
                "h-full transition-[width] duration-300 ease-standard",
                row.tone === "brand"
                  ? "bg-brand-500"
                  : row.label === shared.groupOwner
                    ? "bg-brand-300"
                    : "bg-border-strong"
              )}
              key={row.label}
              style={{
                width: `${Number((row.value * 10_000n) / split.total) / 100}%`
              }}
            />
          ))}
        </div>
        <dl className="space-y-2">
          {rows.map((row) => (
            <div
              className="flex items-baseline justify-between gap-3"
              key={row.label}
            >
              <dt className="flex items-center gap-2 text-sm text-text-secondary">
                <span
                  aria-hidden
                  className={cn(
                    "size-2 rounded-full",
                    row.tone === "brand"
                      ? "bg-brand-500"
                      : row.label === shared.groupOwner
                        ? "bg-brand-300"
                        : "bg-border-strong"
                  )}
                />
                {row.tone === "brand" ? shared.calcAuthor : row.label}
              </dt>
              <dd
                className={cn(
                  "font-semibold text-sm tabular-nums",
                  row.tone === "brand" ? "text-brand-text" : "text-text-primary"
                )}
              >
                {formatAmount(row.value, locale)}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="text-text-secondary text-xs leading-relaxed">
        {shared.calcNote}
      </p>
    </section>
  );
};

export default memo(SocialPaymentCalculator);
