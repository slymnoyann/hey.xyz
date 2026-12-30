import { memo, useMemo } from "react";
import { Link } from "react-router";
import { Caption } from "@/components/Shared/UI/Typography";
import {
  getDefaultUserRewardsMonth,
  getUserRewardsMonthDate,
  isRewardsPeriodFinished
} from "@/data/userRewardsMonths";
import cn from "@/helpers/cn";
import {
  SIDEBAR_CARD_BODY_CLASS,
  SIDEBAR_CARD_LINK_CLASS,
  SIDEBAR_CARD_TITLE_CLASS
} from "@/helpers/designSystem";
import { getLocalizedMonthName } from "@/helpers/getLocalizedMonthName";
import { hapticSelection } from "@/helpers/haptics";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

const SidebarUserRewardsCard = () => {
  const { locale, t } = useLocale();

  const month = getDefaultUserRewardsMonth();
  const description = useMemo(
    () =>
      formatTranslation(t("sidebar.userRewards.description"), {
        month: getLocalizedMonthName(locale, getUserRewardsMonthDate(month))
      }),
    [locale, t, month]
  );

  const handleCtaClick = () => {
    hapticSelection();
  };

  return (
    <div className={cn(SURFACE_CARD_CLASS, "overflow-hidden")}>
      <div className={SIDEBAR_CARD_BODY_CLASS}>
        <h2 className={cn("min-w-0", SIDEBAR_CARD_TITLE_CLASS)}>
          {t("sidebar.userRewards.title")}
        </h2>
        <Caption className="text-pretty leading-snug">
          {isRewardsPeriodFinished(month)
            ? getLocalizedMonthName(locale, getUserRewardsMonthDate(month)) +
              " · " +
              t("experience.finished")
            : description}
        </Caption>
        <Link
          className={SIDEBAR_CARD_LINK_CLASS}
          onClick={handleCtaClick}
          to="/user-rewards"
        >
          {t("sidebar.userRewards.cta")}
        </Link>
      </div>
    </div>
  );
};

export default memo(SidebarUserRewardsCard);
