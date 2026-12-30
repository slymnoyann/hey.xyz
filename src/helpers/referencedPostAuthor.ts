export const hasReferencedPostAuthor = (
  post: { author?: { address?: unknown } | null } | null | undefined
): post is { author: { address: string } } =>
  typeof post?.author?.address === "string";
