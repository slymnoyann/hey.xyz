/** Lens `PostsFilter` / `GroupsFilter` `searchQuery` minimum. */
const LENS_SEARCH_QUERY_MIN_LENGTH = 3;

/** Normalize free-text search input for account / post / group queries. */
export const normalizeSearchQuery = (query: string): string =>
  query.trim().replace(/\s+/g, " ");

export const isLensSearchQueryLongEnough = (query: string): boolean =>
  query.length >= LENS_SEARCH_QUERY_MIN_LENGTH;

/**
 * Account username search: strip leading `@` / `lens/` so `@alice` and
 * `lens/alice` hit the same localName index as `alice`.
 */
export const normalizeAccountSearchQuery = (query: string): string =>
  normalizeSearchQuery(query)
    .replace(/^@+/, "")
    .replace(/^lens\//i, "");
