import getPostData from "@/helpers/getPostData";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import { isOnchainGmOnlyContent } from "@/helpers/onchainGm/parseOnchainGmCommand";
import { postHasPollAction } from "@/helpers/pollActionDetect";
import { isRepost } from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";

/** Used to treat a title as enough substance for rich Keşfet metadata. */
const HIGHLIGHTS_MIN_PROSE_LETTER_COUNT = 16;

/** Text-only captions shorter than this are dropped from Keşfet. */
export const HIGHLIGHTS_MIN_CAPTION_CHARS = 150;

/** Rich-media (image/video/audio/link) captions shorter than this are dropped from Keşfet. */
export const HIGHLIGHTS_MIN_MEDIA_CAPTION_CHARS = 50;

const isShortHighlightsCaption = (plain: string, minChars: number): boolean =>
  plain.replace(/\s+/g, " ").trim().length < minChars;

const RICH_HIGHLIGHTS_METADATA = new Set([
  "AudioMetadata",
  "EmbedMetadata",
  "ImageMetadata",
  "LinkMetadata",
  "LivestreamMetadata",
  "MintMetadata",
  "TransactionMetadata",
  "VideoMetadata"
]);

const stripNonProse = (content: string): string =>
  content
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/@\w+/g, " ")
    .replace(/#\w+/g, " ")
    .replace(/:([a-z0-9_]+):/gi, " ")
    .replace(/\p{Extended_Pictographic}/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const hasExternalUrl = (content: string): boolean =>
  /https?:\/\/\S+/i.test(content);

const hasRichHighlightsMedia = (post: AnyPostFragment): boolean => {
  const metadata = isRepost(post) ? post.repostOf?.metadata : post.metadata;
  const postData = metadata ? getPostData(metadata) : null;

  if (postData?.asset) {
    return true;
  }

  if ((postData?.attachments?.length ?? 0) > 0) {
    return true;
  }

  const title = postData?.title?.trim() ?? "";
  if (title) {
    const titleLetters = stripNonProse(title).match(/\p{L}/gu)?.length ?? 0;
    if (titleLetters >= HIGHLIGHTS_MIN_PROSE_LETTER_COUNT) {
      return true;
    }
  }

  return Boolean(
    metadata?.__typename && RICH_HIGHLIGHTS_METADATA.has(metadata.__typename)
  );
};

/**
 * Post objects from the cache are immutable, and the highlights feed runs
 * this over every post on each of its re-renders; the verdict only depends on
 * the post itself.
 */
const verdictByPost = new WeakMap<object, boolean>();

/** True when a post is too thin for the Keşfet / highlights feed. */
export const isLowSubstanceHighlightsPost = (
  post: AnyPostFragment
): boolean => {
  const cached = verdictByPost.get(post);

  if (cached !== undefined) {
    return cached;
  }

  const verdict = computeIsLowSubstanceHighlightsPost(post);
  verdictByPost.set(post, verdict);

  return verdict;
};

const computeIsLowSubstanceHighlightsPost = (
  post: AnyPostFragment
): boolean => {
  const target = isRepost(post) ? post.repostOf : post;

  if (!target || target.__typename !== "Post") {
    return false;
  }

  if (postHasPollAction(target)) {
    return false;
  }

  const postData = getPostData(target.metadata);
  const content = postData?.content ?? "";

  if (isOnchainGmOnlyContent(content)) {
    return true;
  }

  const plain = markdownToPlainText(content);
  const hasMedia = hasRichHighlightsMedia(target);
  const minChars = hasMedia
    ? HIGHLIGHTS_MIN_MEDIA_CAPTION_CHARS
    : HIGHLIGHTS_MIN_CAPTION_CHARS;

  if (isShortHighlightsCaption(plain, minChars)) {
    return true;
  }

  if (hasMedia) {
    return false;
  }

  const prose = stripNonProse(plain);
  const letterCount = prose.match(/\p{L}/gu)?.length ?? 0;

  if (letterCount === 0) {
    return !hasExternalUrl(content);
  }

  return false;
};

export const filterLowSubstanceHighlightsPosts = <T extends AnyPostFragment>(
  posts: readonly T[]
): T[] => posts.filter((post) => !isLowSubstanceHighlightsPost(post));
