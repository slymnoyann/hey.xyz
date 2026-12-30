#!/usr/bin/env node
/**
 * Measurement-only: compare Lens embedded Post.stats vs filtered list recounts.
 * Does not wire recounts into the UI. Used for upstream evidence / parity checks.
 *
 * Usage:
 *   node script/measurePostStatsDelta.mjs [postId ...]
 *   pnpm stats:delta -- [postId ...]
 *
 * With no IDs, samples the first few Hey-app explore posts.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const LENS_API_URL = "https://api.lens.xyz/graphql";
const HEY_APP = "0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA";
const PAGE_SIZE = "FIFTY";

const graphql = async (query, variables = {}) => {
  const response = await fetch(LENS_API_URL, {
    body: JSON.stringify({ query, variables }),
    headers: { "content-type": "application/json" },
    method: "POST"
  });

  if (!response.ok) {
    throw new Error(`Lens HTTP ${response.status}`);
  }

  const body = await response.json();

  if (body.errors?.length) {
    throw new Error(body.errors[0]?.message ?? "Lens GraphQL errors");
  }

  return body.data;
};

const fetchAllPages = async (fetchPage) => {
  const items = [];
  let cursor;

  do {
    const page = await fetchPage(cursor);
    items.push(...page.items);
    cursor = page.next;
  } while (cursor);

  return items;
};

const isHeyAppPost = (post) =>
  Boolean(
    post?.app?.address &&
      String(post.app.address).toLowerCase() === HEY_APP.toLowerCase()
  );

const STATS_QUERY = `
  query MeasurePostStats($post: PostId!) {
    default: post(request: { post: $post }) {
      __typename
      ... on Post {
        id
        stats {
          comments
          quotes
          reposts
          upvotes: reactions(request: { type: UPVOTE })
          downvotes: reactions(request: { type: DOWNVOTE })
        }
      }
    }
    unflagged: post(request: { post: $post }) {
      __typename
      ... on Post {
        id
        stats(request: { includeModeratorFlagged: false }) {
          comments
          quotes
          reposts
          upvotes: reactions(request: { type: UPVOTE })
          downvotes: reactions(request: { type: DOWNVOTE })
        }
      }
    }
  }
`;

const POST_REACTIONS_QUERY = `
  query MeasurePostReactions($request: PostReactionsRequest!) {
    postReactions(request: $request) {
      items { account { address } }
      pageInfo { next }
    }
  }
`;

const POST_REFERENCES_QUERY = `
  query MeasurePostReferences($request: PostReferencesRequest!) {
    postReferences(request: $request) {
      items {
        __typename
        ... on Post {
          id
          isDeleted
          app { address }
        }
        ... on Repost {
          id
          isDeleted
          app { address }
        }
      }
      pageInfo { next }
    }
  }
`;

const EXPLORE_QUERY = `
  query MeasureExploreSample($request: PostsRequest!) {
    posts(request: $request) {
      items {
        __typename
        ... on Post { id }
        ... on Repost { id repostOf { id } }
      }
    }
  }
`;

const countReactions = async (postId, type) => {
  const items = await fetchAllPages(async (cursor) => {
    const data = await graphql(POST_REACTIONS_QUERY, {
      request: {
        filter: { anyOf: [type] },
        pageSize: PAGE_SIZE,
        post: postId,
        ...(cursor ? { cursor } : {})
      }
    });

    return {
      items: data?.postReactions?.items ?? [],
      next: data?.postReactions?.pageInfo?.next
    };
  });

  return items.length;
};

const countHeyVisibleReferences = async (
  postId,
  referenceType,
  { relevancyFilter, visibilityFilter = "VISIBLE" } = {}
) => {
  const items = await fetchAllPages(async (cursor) => {
    const request = {
      pageSize: PAGE_SIZE,
      referencedPost: postId,
      referenceTypes: [referenceType],
      visibilityFilter,
      ...(relevancyFilter ? { relevancyFilter } : {}),
      ...(cursor ? { cursor } : {})
    };
    const data = await graphql(POST_REFERENCES_QUERY, { request });

    return {
      items: data?.postReferences?.items ?? [],
      next: data?.postReferences?.pageInfo?.next
    };
  });

  return items.filter(
    (item) =>
      item &&
      item.__typename !== "Repost" &&
      !item.isDeleted &&
      isHeyAppPost(item)
  ).length;
};

const countHeyVisibleComments = async (postId) => {
  const [relevant, notRelevant] = await Promise.all([
    countHeyVisibleReferences(postId, "COMMENT_ON", {
      relevancyFilter: "RELEVANT"
    }),
    countHeyVisibleReferences(postId, "COMMENT_ON", {
      relevancyFilter: "NOT_RELEVANT"
    })
  ]);

  return relevant + notRelevant;
};

const resolveSamplePostIds = async (cliIds) => {
  if (cliIds.length > 0) {
    return cliIds;
  }

  const data = await graphql(EXPLORE_QUERY, {
    request: {
      filter: {
        apps: [HEY_APP],
        postTypes: ["ROOT", "QUOTE"]
      },
      pageSize: "TEN"
    }
  });

  const ids = [];

  for (const item of data?.posts?.items ?? []) {
    if (!item) {
      continue;
    }

    if (item.__typename === "Repost" && item.repostOf?.id) {
      ids.push(String(item.repostOf.id));
      continue;
    }

    if (item.id) {
      ids.push(String(item.id));
    }
  }

  return [...new Set(ids)].slice(0, 5);
};

const delta = (embedded, recount) => ({
  delta: embedded - recount,
  embedded,
  recount
});

const measurePost = async (postId) => {
  const data = await graphql(STATS_QUERY, { post: postId });
  const defaultStats = data?.default?.stats ?? {};
  const unflaggedStats = data?.unflagged?.stats ?? {};

  const [
    commentsRecount,
    quotesRecount,
    repostsRecount,
    upvotesRecount,
    downvotesRecount
  ] = await Promise.all([
    countHeyVisibleComments(postId),
    countHeyVisibleReferences(postId, "QUOTE_OF", {
      relevancyFilter: "RELEVANT"
    }),
    countHeyVisibleReferences(postId, "REPOST_OF"),
    countReactions(postId, "UPVOTE"),
    countReactions(postId, "DOWNVOTE")
  ]);

  const fields = ["comments", "quotes", "reposts", "upvotes", "downvotes"];
  const recountByField = {
    comments: commentsRecount,
    downvotes: downvotesRecount,
    quotes: quotesRecount,
    reposts: repostsRecount,
    upvotes: upvotesRecount
  };

  const compare = (stats) =>
    Object.fromEntries(
      fields.map((field) => [
        field,
        delta(Number(stats?.[field] ?? 0), recountByField[field])
      ])
    );

  const flaggedGap = Object.fromEntries(
    fields.map((field) => [
      field,
      Number(defaultStats?.[field] ?? 0) - Number(unflaggedStats?.[field] ?? 0)
    ])
  );

  return {
    flaggedOnlyGap: flaggedGap,
    postId,
    vsDefault: compare(defaultStats),
    vsUnflagged: compare(unflaggedStats)
  };
};

const summarize = (rows) => {
  const fields = ["comments", "quotes", "reposts", "upvotes", "downvotes"];
  const summary = {};

  for (const field of fields) {
    const gaps = rows.map((row) => row.vsUnflagged[field].delta);
    summary[field] = {
      maxAbsDelta: Math.max(0, ...gaps.map((value) => Math.abs(value))),
      mismatchedPosts: gaps.filter((value) => value !== 0).length,
      posts: gaps.length
    };
  }

  return summary;
};

const main = async () => {
  const cliIds = process.argv.slice(2).filter((arg) => !arg.startsWith("-"));
  const postIds = await resolveSamplePostIds(cliIds);

  if (postIds.length === 0) {
    throw new Error("No post IDs to measure");
  }

  const rows = [];

  for (const postId of postIds) {
    process.stderr.write(`Measuring ${postId}...\n`);
    rows.push(await measurePost(postId));
  }

  const report = {
    generatedAt: new Date().toISOString(),
    heyApp: HEY_APP,
    note: "Recount = Visible + Hey-app (+ Relevant/NotRelevant for comments; Relevant for quotes). UI display must not use this script.",
    posts: rows,
    summary: summarize(rows)
  };

  const outPath = path.resolve(
    ROOT_DIR,
    "node_modules/.cache/hey/post-stats-delta.json"
  );
  await writeFile(outPath, `${JSON.stringify(report, null, 2)}\n`);

  console.log(JSON.stringify(report, null, 2));
  process.stderr.write(`\nWrote ${outPath}\n`);
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
