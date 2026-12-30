type PublicationIdentityFields = Pick<
  { slug: unknown; id: unknown },
  "slug" | "id"
>;

export const publicationIdentityKey = (
  post: PublicationIdentityFields
): string => `${String(post.slug)}\0${String(post.id)}`;

export const areSamePublication = (
  left: PublicationIdentityFields,
  right: PublicationIdentityFields
): boolean => publicationIdentityKey(left) === publicationIdentityKey(right);

export const dedupeRepostsById = <T extends { id: unknown }>(
  reposts: T[]
): T[] => {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const row of reposts) {
    const key = String(row.id);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push(row);
  }
  return out;
};
