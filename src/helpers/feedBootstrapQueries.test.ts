import { addTypenameToDocument } from "@apollo/client/utilities";
import { print } from "graphql";
import { describe, expect, it } from "vitest";
import {
  FEED_BOOTSTRAP_HYDRATE_QUERY,
  FEED_BOOTSTRAP_RANK_QUERY
} from "@/helpers/feedBootstrapQueries";
import {
  PostsHighlightsFeedLiteDocument,
  PostsHighlightsRankOnlyDocument
} from "@/indexer/generated";

/**
 * The bootstrap ships the feed documents as plain strings so the entry chunk can
 * start the fetch without pulling in `print`.
 *
 * They are compared against `addTypenameToDocument` output because that is what
 * Apollo actually sends: without `__typename` the rows cannot be written into the
 * Apollo cache, and the ordering helpers key on it. A plain `print` comparison
 * passed while the real payload was missing it, so this asserts the network form.
 */
const expected = (document: Parameters<typeof print>[0]): string =>
  print(addTypenameToDocument(document)).replace(/\s+/g, " ").trim();

describe("feed bootstrap queries", () => {
  it("matches the rank document Apollo sends", () => {
    expect(FEED_BOOTSTRAP_RANK_QUERY.replace(/\s+/g, " ").trim()).toBe(
      expected(PostsHighlightsRankOnlyDocument)
    );
  });

  it("matches the hydrate document Apollo sends", () => {
    expect(FEED_BOOTSTRAP_HYDRATE_QUERY.replace(/\s+/g, " ").trim()).toBe(
      expected(PostsHighlightsFeedLiteDocument)
    );
  });

  it("carries __typename, which the cache and the rank order both require", () => {
    expect(FEED_BOOTSTRAP_RANK_QUERY).toContain("__typename");
    expect(FEED_BOOTSTRAP_HYDRATE_QUERY).toContain("__typename");
  });

  it("keeps the fragment definitions the queries depend on", () => {
    // A query without its fragments is a 400 at runtime, which the bootstrap
    // swallows into a silent no-op.
    expect(FEED_BOOTSTRAP_RANK_QUERY).toContain(
      "fragment HighlightsRankAnyPost"
    );
    expect(FEED_BOOTSTRAP_HYDRATE_QUERY).toContain(
      "fragment FeedHighlightsAnyPost"
    );
  });
});
