import { CheckIcon, MinusIcon } from "@heroicons/react/24/outline";
import { memo, type ReactNode } from "react";
import { PremiumSealIcon } from "@/components/Premium/PremiumBadge";
import {
  PREMIUM_TIER_COLORS,
  PREMIUM_TIER_KEYS,
  PremiumTier,
  type PremiumTierValue
} from "@/data/premium";
import cn from "@/helpers/cn";
import { SURFACE_RAISED_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

type PaidTier = Exclude<PremiumTierValue, typeof PremiumTier.NONE>;

const TIERS: readonly PaidTier[] = [
  PremiumTier.BASIC,
  PremiumTier.PRO,
  PremiumTier.ENTERPRISE
];

/** `true` is a check, `false` a dash, a key is a short word in the cell. */
type Cell = boolean | TranslationKey | number;

interface Row {
  cells: readonly [Cell, Cell, Cell];
  labelKey: TranslationKey;
}

/**
 * Every perk once, side by side. Pro includes Basic and Ultra includes Pro,
 * so a row is the same left to right until a tier adds to it.
 */
const ROWS: readonly Row[] = [
  { cells: [true, true, true], labelKey: "premium.compare.badge" },
  { cells: [true, true, true], labelKey: "premium.compare.allPosts" },
  { cells: [true, true, true], labelKey: "premium.compare.discussions" },
  { cells: [true, true, true], labelKey: "premium.compare.rewards" },
  { cells: [true, true, true], labelKey: "premium.compare.referral" },
  {
    cells: [false, true, "premium.compare.whoToFollowTop"],
    labelKey: "premium.compare.whoToFollow"
  },
  { cells: [false, false, true], labelKey: "premium.compare.youMightLike" },
  { cells: [1, 1, 2], labelKey: "premium.compare.dailyHp" }
];

const PremiumComparisonTable = () => {
  const { t } = useLocale();

  const renderCell = (cell: Cell, tier: PaidTier): ReactNode => {
    if (typeof cell === "number") {
      return (
        <span
          className={cn(
            "text-sm tabular-nums",
            cell > 1 ? "font-semibold text-text-primary" : "text-text-secondary"
          )}
        >
          {cell}
        </span>
      );
    }

    if (typeof cell === "string") {
      return (
        <span className="font-medium text-text-primary text-xs leading-tight">
          {t(cell)}
        </span>
      );
    }

    return cell ? (
      <>
        <CheckIcon
          aria-hidden
          className="mx-auto size-icon-sm"
          style={{ color: PREMIUM_TIER_COLORS[tier] }}
        />
        <span className="sr-only">{t("premium.compare.included")}</span>
      </>
    ) : (
      <>
        <MinusIcon
          aria-hidden
          className="mx-auto size-icon-sm text-text-tertiary"
        />
        <span className="sr-only">{t("premium.compare.notIncluded")}</span>
      </>
    );
  };

  return (
    <section aria-labelledby="premium-compare-title" className="space-y-3">
      <h2
        className="font-semibold text-lg text-text-primary"
        id="premium-compare-title"
      >
        {t("premium.compare.title")}
      </h2>
      <div
        className={cn(
          SURFACE_RAISED_CLASS,
          "overflow-hidden rounded-control border border-border-default"
        )}
      >
        <table className="w-full table-fixed border-collapse text-left">
          <colgroup>
            <col />
            <col className="w-16 sm:w-24" />
            <col className="w-16 sm:w-24" />
            <col className="w-16 sm:w-24" />
          </colgroup>
          <thead>
            <tr className="border-border-default border-b">
              <th
                className="px-3 py-2.5 font-medium text-text-secondary text-xs sm:px-4"
                scope="col"
              >
                {t("premium.compare.feature")}
              </th>
              {TIERS.map((tier) => (
                <th className="px-1 py-2.5 text-center" key={tier} scope="col">
                  <span className="inline-flex flex-col items-center gap-1 sm:flex-row sm:gap-1.5">
                    <PremiumSealIcon
                      className="size-icon-md shrink-0"
                      tier={tier}
                    />
                    <span className="font-semibold text-text-primary text-xs sm:text-sm">
                      {t(
                        `premium.tiers.${PREMIUM_TIER_KEYS[tier]}` as TranslationKey
                      )}
                    </span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr
                className="border-border-subtle border-b last:border-b-0"
                key={row.labelKey}
              >
                <th
                  className="px-3 py-2.5 font-normal text-sm text-text-primary leading-snug sm:px-4"
                  scope="row"
                >
                  {t(row.labelKey)}
                </th>
                {row.cells.map((cell, index) => (
                  <td
                    className="px-1 py-2.5 text-center align-middle"
                    key={TIERS[index]}
                  >
                    {renderCell(cell, TIERS[index])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default memo(PremiumComparisonTable);
