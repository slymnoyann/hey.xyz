import { memo, type ReactNode, useMemo } from "react";
import { Link } from "react-router";
import { Caption } from "@/components/Shared/UI/Typography";
import {
  getDefaultUserRewardsMonth,
  getUserRewardsMonthDate,
  isRewardsPeriodFinished
} from "@/data/userRewardsMonths";
import cn from "@/helpers/cn";
import {
  SIDEBAR_CARD_LINK_CLASS,
  SIDEBAR_CARD_TITLE_CLASS
} from "@/helpers/designSystem";
import { getLocalizedMonthName } from "@/helpers/getLocalizedMonthName";
import { hapticSelection } from "@/helpers/haptics";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

/**
 * Active monthly Hey User Rewards card in the right rail: the month, how the
 * rewards work, and a link to the full `/user-rewards` ranking. It does not
 * list the leaders themselves.
 */
interface SidebarGuestLeaderboardCardProps {
  /** Renders as a border-t section inside an existing sidebar card (no outer card frame). */
  embedded?: boolean;
  /** Shown instead when Supabase is not configured. */
  fallback?: ReactNode;
  /** Optional footer row inside the card, under the ranking link. */
  footer?: ReactNode;
}

const SidebarGuestLeaderboardCard = ({
  embedded = false,
  fallback = null,
  footer = null
}: SidebarGuestLeaderboardCardProps) => {
  const { locale, t } = useLocale();
  const hasSupabase = Boolean(getSupabaseConfig());
  const activeMonth = getDefaultUserRewardsMonth();

  const activeMonthLabel = useMemo(
    () => getLocalizedMonthName(locale, getUserRewardsMonthDate(activeMonth)),
    [activeMonth, locale]
  );

  const description = useMemo(
    () =>
      formatTranslation(t("sidebar.userRewards.description"), {
        month: activeMonthLabel
      }),
    [activeMonthLabel, t]
  );

  if (!hasSupabase) {
    return <>{fallback}</>;
  }

  return (
    <section
      aria-label={t("sidebar.userRewards.title")}
      className={cn(
        embedded
          ? "border-border-default border-t"
          : cn(SURFACE_CARD_CLASS, "overflow-hidden")
      )}
    >
      <div className="px-4 pt-3 pb-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className={SIDEBAR_CARD_TITLE_CLASS}>
            {t("sidebar.userRewards.title")}
          </h2>
          <span className="shrink-0 rounded-full bg-surface-inset px-2 py-0.5 font-medium text-text-secondary text-xs">
            {activeMonthLabel}
            {isRewardsPeriodFinished(activeMonth)
              ? ` · ${t("experience.finished")}`
              : null}
          </span>
        </div>
        <Caption className="mt-1 text-pretty leading-snug">
          {isRewardsPeriodFinished(activeMonth)
            ? t("sidebar.userRewards.cta")
            : description}
        </Caption>
        <Link
          className={cn("mt-2", SIDEBAR_CARD_LINK_CLASS)}
          onClick={() => {
            hapticSelection();
          }}
          to="/user-rewards"
        >
          {t("sidebar.userRewards.cta")}
        </Link>
      </div>
      {footer}
    </section>
  );
};

export default memo(SidebarGuestLeaderboardCard);
