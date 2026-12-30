import { memo } from "react";
import PlatformStatsCard from "./PlatformStatsCard";
import PopularCommunitiesCard from "./PopularCommunitiesCard";
import SidebarSuggestedAccountsCard from "./SidebarSuggestedAccountsCard";
import SidebarYourRankCard from "./SidebarYourRankCard";

/** Rank and monthly rewards share one card (see SidebarYourRankCard). */
const SidebarIntroCardsContent = () => (
  <>
    <PopularCommunitiesCard />
    <SidebarSuggestedAccountsCard />
    <SidebarYourRankCard />
    <PlatformStatsCard />
  </>
);
export default memo(SidebarIntroCardsContent);
