import { getExplorePostContentFingerprint } from "@/helpers/collapseAdjacentDuplicateAuthorPosts";
import { isRepost } from "@/helpers/postHelpers";
import {
  areSamePublication,
  dedupeRepostsById,
  publicationIdentityKey
} from "@/helpers/publicationIdentity";
import type { SidebarIntroCardKey } from "@/helpers/sidebarIntroFeedCards";
import type { SuggestedGroupsFeedItem } from "@/helpers/suggestedGroupsFeed";
import type {
  AnyPostFragment,
  TimelineItemFragment
} from "@/indexer/generated";

export type ExplorePostFeedVirtualItem =
  | { id: string; variant: "post"; post: AnyPostFragment }
  | {
      id: string;
      variant: "collapsedDuplicateContent";
      primary: AnyPostFragment;
      duplicates: AnyPostFragment[];
    }
  | {
      id: string;
      variant: "collapsedReposts";
      timelineItem: TimelineItemFragment;
    }
  | { id: string; variant: "whoToFollow" }
  | SuggestedGroupsFeedItem
  | {
      card: SidebarIntroCardKey;
      id: `feed-sidebar-intro:${SidebarIntroCardKey}`;
      variant: "sidebarIntro";
    };

const buildCollapsedTimelineId = (
  target: { slug: unknown; id: unknown },
  repostIds: readonly string[]
): string =>
  `repost-merge:${publicationIdentityKey(target)}:${repostIds.toSorted().join("|")}`;

interface BuildExploreFeedVirtualItemsOptions {
  collapseDuplicateContent?: boolean;
}

const advancePastRepostBlock = (
  posts: AnyPostFragment[],
  spanEnd: number,
  sharedTarget: { slug: unknown; id: unknown }
): number => {
  const nextIndex = spanEnd + 1;

  if (nextIndex >= posts.length) {
    return nextIndex;
  }

  const nextPost = posts[nextIndex];

  if (!isRepost(nextPost) && areSamePublication(nextPost, sharedTarget)) {
    return nextIndex + 1;
  }

  return nextIndex;
};

const appendRepostSpan = (
  posts: AnyPostFragment[],
  startIndex: number,
  out: ExplorePostFeedVirtualItem[]
): number => {
  const current = posts[startIndex];
  if (!isRepost(current)) {
    out.push({ id: String(current.id), post: current, variant: "post" });
    return startIndex + 1;
  }

  const sharedTarget = current.repostOf;

  let spanEnd = startIndex;
  while (spanEnd + 1 < posts.length) {
    const nextPost = posts[spanEnd + 1];
    if (!isRepost(nextPost)) {
      break;
    }
    if (!areSamePublication(nextPost.repostOf, sharedTarget)) {
      break;
    }
    spanEnd++;
  }

  const run = posts.slice(startIndex, spanEnd + 1).filter(isRepost);
  const firstRepost = run[0];

  if (run.length >= 2) {
    const primary = sharedTarget;
    const repostBodies = dedupeRepostsById(run);
    const repostIds = repostBodies.map((repost) => String(repost.id));
    const collapsedId = buildCollapsedTimelineId(primary, repostIds);
    const timelineItem: TimelineItemFragment = {
      __typename: "TimelineItem",
      comments: [],
      id: collapsedId,
      primary,
      reposts: repostBodies
    };
    out.push({
      id: collapsedId,
      timelineItem,
      variant: "collapsedReposts"
    });
  } else if (firstRepost) {
    out.push({
      id: String(firstRepost.id),
      post: firstRepost,
      variant: "post"
    });
  }

  return advancePastRepostBlock(posts, spanEnd, sharedTarget);
};

/** Build virtual feed rows: optionally drop adjacent duplicate-content runs, then collapse adjacent reposts. */
const buildExploreFeedVirtualItems = (
  posts: AnyPostFragment[],
  { collapseDuplicateContent = false }: BuildExploreFeedVirtualItemsOptions = {}
): ExplorePostFeedVirtualItem[] => {
  if (!posts.length) {
    return [];
  }

  const out: ExplorePostFeedVirtualItem[] = [];
  let index = 0;

  while (index < posts.length) {
    if (collapseDuplicateContent) {
      const contentFingerprint = getExplorePostContentFingerprint(posts[index]);

      let duplicateSpanEnd = index;
      while (
        duplicateSpanEnd + 1 < posts.length &&
        getExplorePostContentFingerprint(posts[duplicateSpanEnd + 1]) ===
          contentFingerprint
      ) {
        duplicateSpanEnd++;
      }

      // Adjacent identical content (≥2): hide the whole run.
      if (duplicateSpanEnd > index) {
        index = duplicateSpanEnd + 1;
        continue;
      }
    }

    index = appendRepostSpan(posts, index, out);
  }

  return out;
};

/** Collapse consecutive Repost edges that target the same publication into one Timeline-shaped row for SinglePost + ActionType. */
export const collapseAdjacentExploreReposts = (
  posts: AnyPostFragment[]
): ExplorePostFeedVirtualItem[] =>
  buildExploreFeedVirtualItems(posts, { collapseDuplicateContent: false });
