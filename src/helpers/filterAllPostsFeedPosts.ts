import { keepFirstAdjacentDuplicateContentPosts } from "@/helpers/collapseAdjacentDuplicateAuthorPosts";
import {
  filterAllPostsFeedAnyPosts,
  type ShouldShowInAllPostsFeedOptions
} from "@/helpers/shouldShowInAllPostsFeed";
import type { AnyPostFragment } from "@/indexer/generated";

const hasRenderableAuthor = (post: AnyPostFragment): boolean =>
  typeof post.author?.address === "string" && post.author.address.length > 0;

export const filterAllPostsFeedPosts = <T extends AnyPostFragment>(
  posts: T[],
  options?: ShouldShowInAllPostsFeedOptions
): T[] =>
  keepFirstAdjacentDuplicateContentPosts(
    (filterAllPostsFeedAnyPosts(posts, options) as T[]).filter(
      hasRenderableAuthor
    )
  );
