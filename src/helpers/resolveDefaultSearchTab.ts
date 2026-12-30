import { resolveSearchTopicToken } from "@/helpers/extractHashtagsFromContent";

type SearchTabTypeParam = "accounts" | "posts" | "groups";

/**
 * Resolve search tab from URL.
 * Explicit `type` always wins so users can switch tabs on `#` / `$` queries.
 * Topic queries only default to posts when `type` is missing.
 */
export const resolveDefaultSearchTab = (
  query: string,
  explicitType?: string | null
): SearchTabTypeParam => {
  const normalizedType = explicitType?.trim().toLowerCase();

  if (
    normalizedType === "accounts" ||
    normalizedType === "posts" ||
    normalizedType === "groups"
  ) {
    return normalizedType;
  }

  if (resolveSearchTopicToken(query)) {
    return "posts";
  }

  return "accounts";
};
