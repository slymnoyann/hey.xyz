import isSameAddress from "@/helpers/isSameAddress";
import type { ContentWarning } from "@/indexer/generated";

const SENSITIVE_WARNINGS = new Set<string>(["NSFW", "SENSITIVE", "SPOILER"]);

export const hasSensitiveContentWarning = (
  warning?: ContentWarning | string | null
): boolean => {
  if (!warning) {
    return false;
  }

  return SENSITIVE_WARNINGS.has(String(warning).toUpperCase());
};

export const getMetadataContentWarning = (
  metadata?: unknown
): ContentWarning | null => {
  if (
    !metadata ||
    typeof metadata !== "object" ||
    !("contentWarning" in metadata)
  ) {
    return null;
  }

  const warning = (
    metadata as { contentWarning?: ContentWarning | string | null }
  ).contentWarning;

  if (!hasSensitiveContentWarning(warning) || !warning) {
    return null;
  }

  return warning as ContentWarning;
};

export const getPostContentWarning = (post: {
  __typename?: string;
  metadata?: unknown;
  repostOf?: { metadata?: unknown } | null;
}): ContentWarning | null => {
  if (post.__typename === "Repost") {
    return getMetadataContentWarning(post.repostOf?.metadata);
  }

  return getMetadataContentWarning(post.metadata);
};

export const shouldGatePostContentWarning = ({
  post,
  viewerAddress
}: {
  post: {
    __typename?: string;
    author?: { address?: string } | null;
    metadata?: unknown;
    repostOf?: {
      author?: { address?: string } | null;
      metadata?: unknown;
    } | null;
  };
  viewerAddress?: string | null;
}): ContentWarning | null => {
  const warning = getPostContentWarning(post);

  if (!warning) {
    return null;
  }

  const authorAddress =
    post.__typename === "Repost"
      ? post.repostOf?.author?.address
      : post.author?.address;

  if (isSameAddress(viewerAddress, authorAddress)) {
    return null;
  }

  return warning;
};
