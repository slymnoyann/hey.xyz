import { HEY_APP } from "@/data/constants";

/**
 * First-query `Post.stats` args used by feed/detail fragments.
 * Keep GraphQL documents in sync with `HEY_POST_STATS_REQUEST_GQL`.
 */
export const HEY_POST_STATS_REQUEST = {
  includeModeratorFlagged: false
} as const;

/** Inline GraphQL `stats(...)` argument string for gql helpers. */
export const HEY_POST_STATS_REQUEST_GQL =
  "request: { includeModeratorFlagged: false }" as const;

/**
 * Target request once Lens `PostStatsParams` supports Hey-visible filters.
 * Do not send these until codegen/schema exposes them — see
 * docs/upstream-post-stats-contract.md and comments on fragment parents.
 */
export const HEY_POST_STATS_REQUEST_INTENDED = {
  apps: [HEY_APP] as const,
  includeModeratorFlagged: false,
  relevancyFilter: "ALL",
  visibilityFilter: "VISIBLE"
} as const;

/** GraphQL to paste when upstream params exist (apps address = HEY_APP). */
export const HEY_POST_STATS_REQUEST_INTENDED_GQL = `request: {
  includeModeratorFlagged: false
  visibilityFilter: VISIBLE
  relevancyFilter: ALL
  apps: ["${HEY_APP}"]
}` as const;
