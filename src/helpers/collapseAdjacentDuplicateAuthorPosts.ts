import { extractFirstExternalUrl } from "@/helpers/extractFirstExternalUrl";
import getPostData from "@/helpers/getPostData";
import { isRepost } from "@/helpers/postHelpers";
import { publicationIdentityKey } from "@/helpers/publicationIdentity";
import type {
  AnyPostFragment,
  PostFragment,
  PostMetadataFragment
} from "@/indexer/generated";

const normalizeContent = (content: string | undefined | null): string =>
  content?.replace(/\s+/g, " ").trim().toLowerCase() ?? "";

const getPrimaryAttachmentUri = (
  metadata: PostMetadataFragment | null | undefined
): string => {
  const data = metadata ? getPostData(metadata) : null;
  if (!data) {
    return "";
  }

  if (data.asset?.uri) {
    return data.asset.uri;
  }

  const firstAttachment = data.attachments?.[0];
  if (!firstAttachment) {
    return "";
  }

  return firstAttachment.uri ?? firstAttachment.coverUri ?? "";
};

export const getExplorePostContentFingerprint = (
  post: AnyPostFragment
): string => {
  if (isRepost(post)) {
    return `repost\0${publicationIdentityKey(post.repostOf)}`;
  }

  const rootPost = post as PostFragment;
  const data = getPostData(rootPost.metadata);
  const content = normalizeContent(data?.content);
  const link = content ? (extractFirstExternalUrl(content) ?? "") : "";
  const attachment = getPrimaryAttachmentUri(rootPost.metadata);
  const quoteKey = rootPost.quoteOf
    ? publicationIdentityKey(rootPost.quoteOf)
    : "";

  return `post\0${content}\0${link}\0${attachment}\0${quoteKey}`;
};

const getAdjacentDuplicateContentKey = (post: AnyPostFragment): string => {
  const authorAddress = isRepost(post)
    ? post.repostOf.author.address
    : post.author.address;

  return `${authorAddress.toLowerCase()}\0${getExplorePostContentFingerprint(post)}`;
};

/** Keep the first post in each consecutive same-author, same-content run. */
export const keepFirstAdjacentDuplicateContentPosts = <
  T extends AnyPostFragment
>(
  posts: readonly T[]
): T[] => {
  if (posts.length < 2) {
    return [...posts];
  }

  const result: T[] = [];
  let previousKey: string | null = null;

  for (const post of posts) {
    const key = getAdjacentDuplicateContentKey(post);

    if (key === previousKey) {
      continue;
    }

    previousKey = key;
    result.push(post);
  }

  return result;
};
