import { memo, useMemo } from "react";
import { Link } from "react-router";
import CommunityCoverListItem from "@/components/Shared/Group/CommunityCoverListItem";
import Skeleton from "@/components/Shared/Skeleton";
import Card from "@/components/Shared/UI/Card";
import { POPULAR_COMMUNITY_FALLBACK_NAMES } from "@/data/popularCommunities";
import {
  SIDEBAR_CARD_HEADER_LINK_CLASS,
  SIDEBAR_CARD_TITLE_CLASS
} from "@/helpers/designSystem";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import usePopularCommunities from "@/hooks/usePopularCommunities";

const SIDEBAR_COMMUNITY_PREVIEW_COUNT = 4;

const PopularCommunitiesCard = () => {
  const { t } = useLocale();
  const { isLoading, items } = usePopularCommunities();
  // The same order as the Communities page: most members first.
  const previewItems = useMemo(
    () =>
      items
        .toSorted(
          (left, right) => (right.memberCount ?? -1) - (left.memberCount ?? -1)
        )
        .slice(0, SIDEBAR_COMMUNITY_PREVIEW_COUNT),
    [items]
  );
  const hasMoreCommunities = items.length > SIDEBAR_COMMUNITY_PREVIEW_COUNT;

  return (
    <Card className="min-w-0 shrink-0 overflow-hidden py-3" variant="panel">
      <div className="flex items-center justify-between gap-2 px-4 pb-1.5">
        <h2 className={SIDEBAR_CARD_TITLE_CLASS}>
          {t("sidebar.popularCommunities.title")}
        </h2>
        {hasMoreCommunities || isLoading ? (
          <Link
            className={SIDEBAR_CARD_HEADER_LINK_CLASS}
            onClick={() => {
              hapticSelection();
            }}
            to="/community"
          >
            {t("sidebar.popularCommunities.showMore")}
          </Link>
        ) : null}
      </div>

      {isLoading && items.length === 0 ? (
        <ul className="!list-none m-0 flex flex-col gap-2 px-1.5 [list-style:none]">
          {Array.from({ length: SIDEBAR_COMMUNITY_PREVIEW_COUNT }).map(
            (_, index) => (
              <li
                className="[list-style:none]"
                key={`popular-community-skeleton-${index}`}
              >
                {/* Compact cover rows are 44px plus their 1px frame. */}
                <Skeleton className="h-[2.875rem] rounded-well" />
              </li>
            )
          )}
        </ul>
      ) : (
        <ul className="!list-none m-0 flex flex-col gap-2 px-1.5 [list-style:none]">
          {previewItems.map(({ address, group, memberCount }) => (
            <CommunityCoverListItem
              address={address}
              compact
              fallbackNames={POPULAR_COMMUNITY_FALLBACK_NAMES}
              group={group}
              key={address}
              memberCount={memberCount}
            />
          ))}
        </ul>
      )}
    </Card>
  );
};

export default memo(PopularCommunitiesCard);
