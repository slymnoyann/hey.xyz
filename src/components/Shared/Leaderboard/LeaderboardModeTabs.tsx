import { memo } from "react";
import { Link } from "react-router";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";
import { getAuthorPayoutLeaderboardPage } from "@/i18n/locales/pages/authorPayoutLeaderboard";

interface LeaderboardModeTabsProps {
  active: "all-time" | "monthly";
}

const LeaderboardModeTabs = ({ active }: LeaderboardModeTabsProps) => {
  const { locale, t } = useLocale();
  const leaderboardCopy = getAuthorPayoutLeaderboardPage(locale);
  const tabs = [
    {
      id: "all-time" as const,
      label: leaderboardCopy.sectionTitle,
      to: "/leaderboard"
    },
    {
      id: "monthly" as const,
      label: t("sidebar.userRewards.title"),
      to: "/user-rewards"
    }
  ];

  return (
    <nav
      aria-label={leaderboardCopy.title}
      className="flex border-border-default border-b bg-surface-chrome px-3"
    >
      {tabs.map((tab) => {
        const isCurrent = tab.id === active;

        return (
          <Link
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "relative flex min-h-11 flex-1 items-center justify-center px-3 py-2 text-center text-sm transition-colors duration-150 ease-standard",
              FOCUS_RING_CLASS,
              isCurrent
                ? "font-semibold text-text-primary"
                : "font-medium text-text-secondary hover:text-text-primary"
            )}
            key={tab.id}
            onClick={() => hapticSelection()}
            to={tab.to}
          >
            <span className="truncate">{tab.label}</span>
            {isCurrent ? (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-4 bottom-0 h-[3px] rounded-full bg-brand-500"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
};

export default memo(LeaderboardModeTabs);
