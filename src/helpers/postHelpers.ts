import getPostData from "@/helpers/getPostData";
import { isPathForGroupAddress } from "@/helpers/isGroupPagePath";
import type {
  AnyPostFragment,
  PostFragment,
  PostGroupInfoFragment
} from "@/indexer/generated";

type Typename<T = string> = { [key in "__typename"]?: T };

type PickByTypename<
  T extends Typename,
  P extends T["__typename"] | undefined
> = T extends {
  __typename?: P;
}
  ? T
  : never;

export const isRepost = <T extends AnyPostFragment>(
  post: null | T
): post is PickByTypename<T, "Repost"> => {
  return post?.__typename === "Repost";
};

export const isCommentPost = (post: {
  __typename?: string;
  commentOn?: unknown;
  id?: unknown;
  quoteOf?: unknown;
  root?: { id?: unknown } | null;
}): boolean => {
  if (post.__typename !== "Post") {
    return false;
  }
  if (post.quoteOf) {
    return false;
  }
  if (post.commentOn) {
    return true;
  }
  const rootId = post.root?.id;
  const selfId = post.id;
  if (
    rootId !== undefined &&
    rootId !== null &&
    selfId !== undefined &&
    String(rootId) !== String(selfId)
  ) {
    return true;
  }
  return false;
};

export const resolveTargetPostFromAny = (
  post: AnyPostFragment | null | undefined
): PostFragment | null => {
  if (!post) {
    return null;
  }

  if (isRepost(post)) {
    return post.repostOf ?? null;
  }

  if (post.__typename === "Post") {
    return post;
  }

  return null;
};

export const getPostFeedGroup = (
  post: AnyPostFragment | null | undefined
): PostGroupInfoFragment | null => {
  const target = resolveTargetPostFromAny(post);
  const group = target?.feed?.group;

  if (!group?.metadata?.name?.trim()) {
    return null;
  }

  return group as PostGroupInfoFragment;
};

export const shouldShowPostedInGroup = (
  post: AnyPostFragment | null | undefined,
  pathname: string
): boolean => {
  const group = getPostFeedGroup(post);

  if (!group) {
    return false;
  }

  return !isPathForGroupAddress(pathname, String(group.address));
};

export const resolveTargetPostIdFromAny = (
  post: AnyPostFragment | null | undefined
): string | undefined => resolveTargetPostFromAny(post)?.id;

/** True when a cached/network post belongs to `/posts/:slug` (slug or id). */
export const isPostForRouteSlug = (
  post: AnyPostFragment | null | undefined,
  slug: string | undefined
): boolean => {
  if (!post || !slug) {
    return false;
  }

  if (post.slug === slug || String(post.id) === slug) {
    return true;
  }

  if (!isRepost(post)) {
    return false;
  }

  return (
    post.repostOf?.slug === slug ||
    (post.repostOf?.id != null && String(post.repostOf.id) === slug)
  );
};

/** Feed shells must win over a network/cache husk with no body, media, or quote. */
export const postHasRenderableBody = (
  post: AnyPostFragment | null | undefined
): boolean => {
  const target = resolveTargetPostFromAny(post);

  if (!target) {
    return false;
  }

  const data = getPostData(target.metadata);

  if (data?.content?.trim()) {
    return true;
  }

  if (data?.asset?.uri) {
    return true;
  }

  if (data?.attachments?.some((attachment) => Boolean(attachment.uri))) {
    return true;
  }

  return Boolean("quoteOf" in target && target.quoteOf);
};
