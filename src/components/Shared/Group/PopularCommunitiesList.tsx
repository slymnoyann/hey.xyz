import { useCallback, useMemo } from "react";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import CommunityCoverListItem from "@/components/Shared/Group/CommunityCoverListItem";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import useCommunityGroups from "@/hooks/useCommunityGroups";
import { useLocale } from "@/hooks/useLocale";

interface PopularCommunitiesListProps {
  className?: string;
  onJoined?: () => void;
  showIntro?: boolean;
}

const PopularCommunitiesList = ({
  className,
  onJoined,
  showIntro = true
}: PopularCommunitiesListProps) => {
  const { t } = useLocale();
  const { items, isLoading, refetch } = useCommunityGroups();

  const handleJoined = useCallback(() => {
    refetch();
    onJoined?.();
  }, [onJoined, refetch]);

  const sortedItems = useMemo(
    () =>
      items.toSorted(
        (left, right) => (right.memberCount ?? -1) - (left.memberCount ?? -1)
      ),
    [items]
  );

  return (
    <div className={cn(PROFILE_SHELL_CLASS, className)}>
      {showIntro ? (
        <div className="space-y-0.5 px-5 py-4 text-left">
          <div className="font-semibold text-sm text-text-primary">
            {t("home.feed.suggestedGroups.title")}
          </div>
          <div className="text-text-secondary text-xs">
            {t("home.feed.suggestedGroups.subtitle")}
          </div>
        </div>
      ) : null}
      {isLoading && items.length === 0 ? (
        <ul
          aria-busy="true"
          className="!list-none m-0 flex flex-col gap-3 px-5 pb-6 [list-style:none]"
        >
          {Array.from({ length: 8 }).map((_, index) => (
            <li
              className={cn(
                SURFACE_WELL_FRAMED_CLASS,
                "flex min-h-[5.5rem] items-center gap-3 px-3 py-3.5 [list-style:none]"
              )}
              key={`community-skeleton-${index}`}
            >
              <Skeleton className="mt-0.5 size-10 shrink-0 self-start rounded-control" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 w-32 rounded" />
                <Skeleton className="h-3 w-20 rounded" />
                <Skeleton className="h-3 w-11/12 rounded" />
              </div>
              <Skeleton className="h-9 w-20 shrink-0 rounded-full" />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="!list-none m-0 flex flex-col gap-3 px-5 pb-6 [list-style:none]">
          {sortedItems.map(({ address, group, memberCount }) => (
            <CommunityCoverListItem
              address={address}
              group={group}
              key={address}
              memberCount={memberCount}
              onJoined={handleJoined}
              showDescription
              showJoinAction
            />
          ))}
        </ul>
      )}
    </div>
  );
};

export default PopularCommunitiesList;
