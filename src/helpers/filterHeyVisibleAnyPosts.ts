import { passesModerationFiltersForAnyPost } from "@/helpers/filterVisibleThreadReferences";
import { isAnyPostPublicationFromHeyApp } from "@/helpers/isPublicationFromHeyApp";
import type { AnyPostFragment } from "@/indexer/generated";

export const shouldShowHeyVisibleAnyPost = (post: AnyPostFragment): boolean =>
  isAnyPostPublicationFromHeyApp(post) &&
  passesModerationFiltersForAnyPost(post);

export const filterHeyVisibleAnyPosts = <T extends AnyPostFragment>(
  posts: T[]
): T[] => posts.filter(shouldShowHeyVisibleAnyPost) as T[];
