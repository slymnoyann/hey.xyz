export const resolveIndexedPublicationSlug = (indexedPost: {
  slug?: unknown;
}): string | null => {
  if (indexedPost.slug == null) {
    return null;
  }

  const slug = String(indexedPost.slug);
  return slug.length > 0 ? slug : null;
};
