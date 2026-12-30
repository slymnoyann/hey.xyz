import type { ReactNode } from "react";
import { useLocation } from "react-router";
import { TextBar, TextBars } from "@/components/Shared/Shimmer/TextBars";
import Skeleton from "@/components/Shared/Skeleton";
import {
  getDefaultUserRewardsMonth,
  getUserRewardsMonthDate,
  isRewardsPeriodFinished
} from "@/data/userRewardsMonths";
import cn from "@/helpers/cn";
import {
  SIDEBAR_CARD_BODY_CLASS,
  STAT_TILE_LABEL_CLASS,
  STAT_TILE_VALUE_CLASS
} from "@/helpers/designSystem";
import { getLocalizedMonthName } from "@/helpers/getLocalizedMonthName";
import {
  SURFACE_CARD_CLASS,
  SURFACE_WELL_CLASS
} from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const COMMUNITY_ROW_COUNT = 4;
const ACCOUNT_ROW_COUNT = 3;

const CardTitle = ({ width }: { width: string }) => (
  <TextBar
    barClassName={width}
    className="font-semibold text-sm leading-snug"
  />
);

/** Header row: title on the left, "see all" link on the right. */
const CardHeader = ({
  className,
  titleWidth
}: {
  className: string;
  titleWidth: string;
}) => (
  <div className={cn("flex items-center justify-between gap-2", className)}>
    <CardTitle width={titleWidth} />
    <TextBar barClassName="w-14" className="text-xs" />
  </div>
);

/** PopularCommunitiesCard: header + four compact cover rows. */
const PopularCommunitiesPlaceholder = () => (
  <div className={cn(SURFACE_CARD_CLASS, "overflow-hidden py-3")}>
    <CardHeader className="px-4 pb-1.5" titleWidth="w-28" />
    <ul className="!list-none m-0 flex flex-col gap-2 px-1.5 [list-style:none]">
      {Array.from({ length: COMMUNITY_ROW_COUNT }, (_, index) => (
        <li className="[list-style:none]" key={`community-${index}`}>
          <Skeleton className="h-[2.875rem] rounded-well" />
        </li>
      ))}
    </ul>
  </div>
);

/** SidebarSuggestedAccountsCard: header + three compact account rows. */
const WhoToFollowPlaceholder = () => (
  <div className={cn(SURFACE_CARD_CLASS, "overflow-hidden py-3")}>
    <CardHeader className="px-4 pb-2" titleWidth="w-24" />
    <ul className="!list-none m-0 flex flex-col gap-1 px-2 [list-style:none]">
      {Array.from({ length: ACCOUNT_ROW_COUNT }, (_, index) => (
        <li
          className="flex items-center gap-x-2.5 px-2 py-1.5 [list-style:none]"
          key={`account-${index}`}
        >
          <Skeleton className="size-9 shrink-0 rounded-avatar" />
          <div className="min-w-0 flex-1">
            <TextBar barClassName="w-24" className="text-sm" />
            <TextBar barClassName="w-16" className="text-xs" />
          </div>
          <Skeleton className="h-9 w-[4.5rem] shrink-0 rounded-full sm:h-10" />
        </li>
      ))}
    </ul>
  </div>
);

/** SidebarGuestLeaderboardCard: title + month pill, caption, CTA link. */
const UserRewardsBlock = () => {
  const { locale, t } = useLocale();
  const month = getDefaultUserRewardsMonth();
  const description = isRewardsPeriodFinished(month)
    ? t("sidebar.userRewards.cta")
    : formatTranslation(t("sidebar.userRewards.description"), {
        month: getLocalizedMonthName(locale, getUserRewardsMonthDate(month))
      });

  return (
    <div className="px-4 pt-3 pb-1">
      <div className="flex items-center justify-between gap-2">
        <CardTitle width="w-32" />
        <Skeleton className="h-5 w-16 shrink-0 rounded-full" />
      </div>
      <TextBars className="mt-1 text-pretty text-xs leading-snug">
        {description}
      </TextBars>
      <div className="mt-2 flex min-h-11 items-center">
        <TextBar barClassName="w-28" className="text-sm" />
      </div>
    </div>
  );
};

/**
 * YourRankCard's own loading state (compact), with the rewards block as its
 * footer — what `SidebarYourRankCard` mounts first for a signed-in reader.
 */
const RankCardPlaceholder = () => (
  <div className={cn(SURFACE_CARD_CLASS, "overflow-hidden")}>
    <div className="px-4 py-3">
      <CardTitle width="w-32" />
      <div className="mt-3 flex items-center gap-2">
        <span className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center">
          <Skeleton className="size-10 rounded-avatar" />
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-3 w-16 rounded" />
        </div>
        <Skeleton className="h-7 w-16 shrink-0 rounded-full" />
      </div>
    </div>
    <div className="space-y-1.5 border-border-default border-t px-4 py-3">
      <TextBar barClassName="w-24" className="text-xs" />
      <Skeleton className="h-11 w-full rounded-control" />
    </div>
    <div className="border-border-default border-t">
      <UserRewardsBlock />
    </div>
  </div>
);

/** Mirrors the branches of `SidebarYourRankCard` for the current route. */
const RankSlotPlaceholder = () => {
  const { currentAccount } = useAccountStore();
  const { pathname } = useLocation();
  const isUserRewardsPage =
    pathname === "/user-rewards" || pathname.startsWith("/user-rewards/");
  const isLeaderboardPage =
    pathname === "/leaderboard" ||
    pathname.startsWith("/social-payment/leaderboard");

  if (isUserRewardsPage) {
    return null;
  }

  if (!currentAccount || isLeaderboardPage) {
    return (
      <div className={cn(SURFACE_CARD_CLASS, "overflow-hidden")}>
        <UserRewardsBlock />
      </div>
    );
  }

  return <RankCardPlaceholder />;
};

const StatTile = () => (
  <div className={cn(SURFACE_WELL_CLASS, "min-w-0 p-3")}>
    <TextBar barClassName="w-16" className={STAT_TILE_LABEL_CLASS} />
    <TextBar barClassName="w-20" className={STAT_TILE_VALUE_CLASS} />
  </div>
);

/** PlatformStatsCard: title + two stat tiles. */
const PlatformStatsPlaceholder = () => (
  <div className={cn(SURFACE_CARD_CLASS, "overflow-hidden")}>
    <div className={SIDEBAR_CARD_BODY_CLASS}>
      <CardTitle width="w-28" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        <StatTile />
        <StatTile />
      </div>
    </div>
  </div>
);

/**
 * Card-for-card stand-in for `SidebarIntroCardsContent`, in the same order
 * and gap as the rail (`PageSidebar` spaces cards with `gap-y-4`), so the
 * lazy swap and the idle swap do not shift the rail. Each card reuses the
 * real card's padding, row geometry and text line boxes. Change both files
 * together when a card's chrome changes.
 */
const SidebarIntroCardsPlaceholder = (): ReactNode => (
  <div aria-hidden className="flex flex-col gap-y-4">
    <PopularCommunitiesPlaceholder />
    <WhoToFollowPlaceholder />
    <RankSlotPlaceholder />
    <PlatformStatsPlaceholder />
  </div>
);

export default SidebarIntroCardsPlaceholder;
