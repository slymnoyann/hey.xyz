import { memo, useEffect, useState } from "react";
import FeedPostsShimmer from "@/components/Shared/FeedPostsShimmer";
import {
  HOME_FEED_HEADER_LOCK_CLASS,
  PAGE_LAYOUT_ROW_CLASS,
  PAGE_SIDEBAR_CLASS,
  PAGE_SIDEBAR_MIRROR_CLIP_CLASS,
  PAGE_SIDEBAR_SEARCH_CLASS,
  pageFeedColumnClass,
  STICKY_COLUMN_HEADER_ROW_CLASS
} from "@/components/Shared/layoutShell";
import MobileTopBar from "@/components/Shared/Navbar/MobileTopBar";
import DailyHpClaimCardSkeleton from "@/components/Shared/Sidebar/DailyHpClaimCardSkeleton";
import SidebarIntroCardsPlaceholder from "@/components/Shared/Sidebar/SidebarIntroCardsPlaceholder";
import Skeleton from "@/components/Shared/Skeleton";
import { FEED_POST_FRAME_PADDING_CLASS } from "@/data/constants";
import cn from "@/helpers/cn";
import {
  HEY_FEED_BOOTSTRAP_EVENT,
  readAvailableFeedBootstrapPosts
} from "@/helpers/feedBootstrap";
import { readPreparedLcpFrameHeightPx } from "@/helpers/preloadPreparedDiscoverLcp";
import {
  SIDEBAR_SEARCH_CARD_CLASS,
  SIDEBAR_SEARCH_WELL_CLASS,
  SURFACE_CHROME_CLASS
} from "@/helpers/surfaceLayers";
import { useAccountStore } from "@/store/persisted/useAccountStore";

export const HOME_FEED_SHIMMER_COUNT = 6;

/** Same feed skeleton as Home Suspense and Discover data-load. */
export const HomeFeedPostsShimmer = () => {
  const [firstMediaHeightPx, setFirstMediaHeightPx] = useState<number | null>(
    null
  );

  useEffect(() => {
    const applyFrame = (): void => {
      const posts = readAvailableFeedBootstrapPosts();

      if (!posts) {
        return;
      }

      const height = readPreparedLcpFrameHeightPx(posts);

      if (height) {
        setFirstMediaHeightPx(height);
      }
    };

    applyFrame();
    window.addEventListener(HEY_FEED_BOOTSTRAP_EVENT, applyFrame);

    return () => {
      window.removeEventListener(HEY_FEED_BOOTSTRAP_EVENT, applyFrame);
    };
  }, []);

  return (
    <FeedPostsShimmer
      count={HOME_FEED_SHIMMER_COUNT}
      fillViewport
      firstMediaHeightPx={firstMediaHeightPx}
      hideCard
    />
  );
};

const HomeFeedHeaderShimmer = ({ isSignedIn }: { isSignedIn: boolean }) => (
  <div
    className={cn(
      "sticky top-0 z-sticky border-b max-md:mb-px",
      HOME_FEED_HEADER_LOCK_CLASS,
      SURFACE_CHROME_CLASS
    )}
    data-sticky-feed-bar
  >
    <div className="border-border-default border-b md:hidden">
      <MobileTopBar />
    </div>
    <div
      className={cn(
        "w-full min-w-0 overflow-x-clip",
        STICKY_COLUMN_HEADER_ROW_CLASS
      )}
    >
      <div
        className={cn(
          "grid w-full min-w-0 px-0",
          isSignedIn ? "grid-cols-2" : "grid-cols-2",
          STICKY_COLUMN_HEADER_ROW_CLASS
        )}
      >
        <div className="flex items-center justify-center">
          <Skeleton className="h-3.5 w-20 rounded" />
        </div>
        <div className="flex items-center justify-center">
          <Skeleton className="h-3.5 w-16 rounded" />
        </div>
      </div>
    </div>
  </div>
);

const PageSidebarShimmer = ({ isSignedIn }: { isSignedIn: boolean }) => (
  <aside className={PAGE_SIDEBAR_CLASS}>
    <div className={PAGE_SIDEBAR_SEARCH_CLASS}>
      <div className={SIDEBAR_SEARCH_CARD_CLASS}>
        <Skeleton className={cn("w-full", SIDEBAR_SEARCH_WELL_CLASS)} />
      </div>
    </div>
    <div className={PAGE_SIDEBAR_MIRROR_CLIP_CLASS}>
      <div className="flex flex-col gap-y-4 pt-4 pb-8">
        {isSignedIn ? <DailyHpClaimCardSkeleton /> : null}
        <SidebarIntroCardsPlaceholder />
        <div className="flex flex-wrap gap-x-3 gap-y-2 px-3">
          <Skeleton className="h-3.5 w-24 rounded" />
          <Skeleton className="h-3.5 w-12 rounded" />
          <Skeleton className="h-3.5 w-16 rounded" />
          <Skeleton className="h-3.5 w-14 rounded" />
        </div>
      </div>
    </div>
  </aside>
);

/**
 * HomeComposePrompt's two shapes. Signed in: avatar + prompt line, then the
 * tool row (7 tools, a divider) and the Post button. Guest: logo, two text
 * lines and two buttons on one row.
 */
const HomeComposePromptShimmer = ({ isSignedIn }: { isSignedIn: boolean }) =>
  isSignedIn ? (
    <div
      aria-hidden
      className={cn(
        "border-border-default border-b bg-surface-raised",
        FEED_POST_FRAME_PADDING_CLASS,
        "pt-4 pb-3"
      )}
    >
      <div className="flex items-center gap-x-3">
        <Skeleton className="size-9 shrink-0 rounded-avatar md:size-11" />
        <div className="flex min-h-11 w-full items-center">
          <Skeleton className="h-4 w-40 rounded-full" />
        </div>
      </div>
      <div className="mt-1 flex min-w-0 items-center py-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-0 sm:gap-0.5 sm:pl-10 md:pl-12">
          {Array.from({ length: 6 }, (_, index) => (
            <span
              className={cn(
                "inline-flex h-11 w-9 shrink-0 items-center justify-center sm:size-10",
                index === 3 && "ms-1.5 sm:ms-3"
              )}
              key={`tool-${index}`}
            >
              <Skeleton className="size-icon-lg rounded-well" />
            </span>
          ))}
        </div>
        <Skeleton className="ms-2 h-10 w-20 shrink-0 rounded-full sm:ms-3 sm:w-[5.5rem]" />
      </div>
    </div>
  ) : (
    <div
      aria-hidden
      className={cn(
        "border-border-default border-b bg-surface-raised",
        FEED_POST_FRAME_PADDING_CLASS,
        "py-3"
      )}
    >
      <div className="flex min-h-11 items-center gap-x-1.5 sm:gap-x-3">
        <Skeleton className="mr-1.5 hidden size-9 shrink-0 rounded-avatar sm:mr-0 md:size-11 min-[390px]:block" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-4 w-36 rounded-full" />
          <Skeleton className="hidden h-3 w-52 rounded-full sm:block" />
        </div>
        <Skeleton className="h-11 w-20 shrink-0 rounded-full sm:h-9" />
        <Skeleton className="h-11 w-24 shrink-0 rounded-full sm:h-9" />
      </div>
    </div>
  );

/** Home Suspense fallback: feed column + desktop right rail (1108px+). */
const HomePageShimmer = () => {
  const isSignedIn = Boolean(useAccountStore().currentAccount);

  return (
    <div className={PAGE_LAYOUT_ROW_CLASS}>
      <div
        className={pageFeedColumnClass({
          compactSpacing: true,
          enableEnterAnimation: false,
          zeroTopMargin: true
        })}
      >
        <HomeFeedHeaderShimmer isSignedIn={isSignedIn} />
        <HomeComposePromptShimmer isSignedIn={isSignedIn} />
        <HomeFeedPostsShimmer />
      </div>
      <PageSidebarShimmer isSignedIn={isSignedIn} />
    </div>
  );
};

export default memo(HomePageShimmer);
