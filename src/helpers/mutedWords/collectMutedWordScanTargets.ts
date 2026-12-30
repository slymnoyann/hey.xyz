import { extractHashtagsFromContentUnlimited } from "@/helpers/extractHashtagsFromContent";
import getPostData from "@/helpers/getPostData";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import type { MutedWordScanTarget } from "@/helpers/mutedWords/types";
import { resolveTargetPostFromAny } from "@/helpers/postHelpers";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import type { PostMetadataLike } from "@/types/lensFragments";

const scanTargetCache = new WeakMap<object, MutedWordScanTarget[]>();

interface ScanAuthor {
  address?: string | null;
  operations?: { isFollowedByMe?: boolean | null } | null;
}

interface ScanPostLike {
  author?: ScanAuthor | null;
  metadata?: PostMetadataLike | null;
  quoteOf?: ScanPostLike | null;
}

const collectTextParts = (
  metadata: PostMetadataLike | null | undefined
): {
  content: string;
  extras: string[];
} => {
  const data = getPostData(metadata);
  const extras: string[] = [];

  if (data?.title) {
    extras.push(data.title);
  }

  if (data?.asset?.alt) {
    extras.push(data.asset.alt);
  }

  if (data?.asset?.title) {
    extras.push(data.asset.title);
  }

  for (const attachment of data?.attachments ?? []) {
    if (attachment.alt) {
      extras.push(attachment.alt);
    }
  }

  return {
    content: data?.content ?? "",
    extras
  };
};

const collectScanTarget = (post: ScanPostLike): MutedWordScanTarget => {
  const { content, extras } = collectTextParts(post.metadata);
  const textParts = [content, ...extras].filter((part) => part.trim().length);

  return {
    isFollowingAuthor: Boolean(post.author?.operations?.isFollowedByMe),
    tags: extractHashtagsFromContentUnlimited(content),
    text: textParts.length ? markdownToPlainText(textParts.join(" ")) : ""
  };
};

export const collectMutedWordScanTargets = (
  post: AnyPostFragment
): MutedWordScanTarget[] => {
  const cached = scanTargetCache.get(post);

  if (cached) {
    return cached;
  }

  const targetPost = resolveTargetPostFromAny(post) as
    | (PostFragment & ScanPostLike)
    | null;

  if (!targetPost) {
    const empty: MutedWordScanTarget[] = [];
    scanTargetCache.set(post, empty);
    return empty;
  }

  const targets = [collectScanTarget(targetPost)];
  const quoted = targetPost.quoteOf;

  if (quoted) {
    targets.push(collectScanTarget(quoted));
  }

  scanTargetCache.set(post, targets);
  return targets;
};
