import { GiftIcon } from "@heroicons/react/24/outline";
import { memo, useMemo } from "react";
import { Link } from "react-router";
import { Caption } from "@/components/Shared/UI/Typography";
import {
  getDefaultUserRewardsMonth,
  getUserRewardsMonthDate,
  isRewardsPeriodFinished
} from "@/data/userRewardsMonths";
import cn from "@/helpers/cn";
import { getLocalizedMonthName } from "@/helpers/getLocalizedMonthName";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

/**
 * The monthly user rewards, as the last row of the rank card. It used to be a
 * card of its own right under the leaderboard, saying the same thing twice.
 */
const SidebarRewardsNote = () => {
  const { locale, t } = useLocale();

  const month = getDefaultUserRewardsMonth();
  const description = useMemo(
    () =>
      formatTranslation(t("sidebar.userRewards.description"), {
        month: getLocalizedMonthName(locale, getUserRewardsMonthDate(month))
      }),
    [locale, t, month]
  );

  return (
    <div className="border-border-default border-t px-2 py-1.5">
      <Link
        className={cn(
          "flex min-h-11 items-start gap-2.5 rounded-control px-2 py-2 transition-colors hover:bg-surface-hover",
          FOCUS_RING_CLASS
        )}
        onClick={() => {
          hapticSelection();
        }}
        to="/user-rewards"
      >
        <GiftIcon
          aria-hidden
          className="mt-0.5 size-icon-sm shrink-0 text-brand-text"
        />
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-sm text-text-primary leading-snug">
            {t("sidebar.userRewards.title")}
          </span>
          <Caption className="mt-0.5 text-pretty leading-snug">
            {isRewardsPeriodFinished(month)
              ? t("experience.finished")
              : description}
          </Caption>
        </span>
      </Link>
    </div>
  );
};

export default memo(SidebarRewardsNote);
