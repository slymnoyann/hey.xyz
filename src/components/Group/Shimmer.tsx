import { useEffect, useMemo } from "react";
import {
  PROFILE_COVER_CLASS,
  PROFILE_DETAILS_CLASS,
  PROFILE_PAGE_SHELL_CLASS
} from "@/components/Account/profileLayout";
import BackButton from "@/components/Shared/BackButton";
import Cover, { resolveCoverSources } from "@/components/Shared/Cover";
import FeedPostsShimmer from "@/components/Shared/FeedPostsShimmer";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import GraphStatsShimmer from "@/components/Shared/Shimmer/GraphStatsShimmer";
import Skeleton from "@/components/Shared/Skeleton";
import { preloadCoverLcpImage } from "@/helpers/feedLcpImage";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import { readGroupBootstrap } from "@/helpers/readGroupBootstrap";
import useGroupRouteAddress from "@/hooks/useGroupRouteAddress";
import { useLocale } from "@/hooks/useLocale";

const GroupPageShimmer = () => {
  const { t } = useLocale();
  const { address } = useGroupRouteAddress();
  const bootstrap = useMemo(() => readGroupBootstrap({ address }), [address]);
  const title = bootstrap?.name?.trim() || t("navbar.groups");
  const coverPicture =
    bootstrap?.coverPicture?.trim() || bootstrap?.image?.trim() || "";

  useEffect(() => {
    if (!coverPicture) {
      return;
    }

    const { desktopSrc, isDefaultCover, mobileSrc } =
      resolveCoverSources(coverPicture);
    if (isDefaultCover) {
      return;
    }

    preloadCoverLcpImage(mobileSrc, desktopSrc);
  }, [coverPicture]);

  return (
    <PageLayoutFeed title={title}>
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        solidStickyBackground
        title={title}
        titleClassName="font-bold"
      />
      <div className={PROFILE_PAGE_SHELL_CLASS}>
        {coverPicture ? (
          <Cover
            className={PROFILE_COVER_CLASS}
            cover={coverPicture}
            priority
          />
        ) : (
          <Skeleton className={`${PROFILE_COVER_CLASS} h-52 sm:h-64`} />
        )}
        <div className={`${PROFILE_DETAILS_CLASS} space-y-3`}>
          <div className="flex items-end justify-between gap-3">
            <div className="relative -mt-24 size-32 shrink-0 sm:-mt-24 sm:size-36">
              <Skeleton className="size-32 rounded-control border border-border-default ring-3 ring-surface-raised sm:size-36 dark:ring-surface-canvas" />
            </div>
            <div className="mt-4 mb-0.5 flex min-w-0 flex-1 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
              <Skeleton className="h-9 w-28 rounded-full sm:h-10 sm:w-32" />
              <Skeleton className="h-9 w-20 rounded-full sm:h-10 sm:w-24" />
              <Skeleton className="size-9 rounded-full sm:size-10" />
            </div>
          </div>
          <div className="space-y-3">
            {bootstrap?.name ? (
              <div className="truncate font-bold text-lg leading-tight sm:text-2xl">
                {bootstrap.name}
              </div>
            ) : (
              <Skeleton className="h-6 w-1/3 rounded-control sm:h-7" />
            )}
          </div>
          <div className="space-y-3">
            {bootstrap?.description ? (
              <p className="line-clamp-3 text-sm text-text-secondary">
                {markdownToPlainText(bootstrap.description)}
              </p>
            ) : (
              <>
                <Skeleton className="h-3.5 w-7/12 rounded-control" />
                <Skeleton className="h-3.5 w-1/3 rounded-control" />
              </>
            )}
            <Skeleton className="h-4 w-36 rounded-full" />
            <GraphStatsShimmer count={3} />
          </div>
        </div>
        <div aria-hidden className="py-0.5">
          {/* Feed, Replies, Media — same three tabs as Group/FeedType. */}
          <div className="grid grid-cols-3 gap-1 rounded-well border border-border-default bg-surface-inset p-0.5">
            <Skeleton className="h-8 rounded-well" />
            <Skeleton className="h-8 rounded-well" />
            <Skeleton className="h-8 rounded-well" />
          </div>
        </div>
        <FeedPostsShimmer count={4} fillViewport={false} hideCard />
      </div>
    </PageLayoutFeed>
  );
};

export default GroupPageShimmer;
