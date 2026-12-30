import buildCommentAncestorChainTopToBottom from "@/helpers/buildCommentAncestorChain";
import { dedupeRepostsById } from "@/helpers/publicationIdentity";
import { hasReferencedPostAuthor } from "@/helpers/referencedPostAuthor";
import type { PostFragment, TimelineItemFragment } from "@/indexer/generated";

const asThreadPost = (post: { id: unknown }): PostFragment =>
  post as unknown as PostFragment;

const normalizeAddress = (address: unknown): string | null =>
  typeof address === "string" && address.length > 0
    ? address.toLowerCase()
    : null;

const getAuthorAddress = (
  post: { author?: { address?: unknown } | null } | null | undefined
): string | null => normalizeAddress(post?.author?.address);

const isSameAuthor = (
  left: { author?: { address?: unknown } | null } | null | undefined,
  right: { author?: { address?: unknown } | null } | null | undefined
): boolean => {
  const leftAddress = getAuthorAddress(left);
  const rightAddress = getAuthorAddress(right);

  return leftAddress !== null && leftAddress === rightAddress;
};

interface AuthorWithOperations {
  author?: {
    address?: unknown;
    operations?: { isFollowedByMe?: boolean | null } | null;
  } | null;
}

/**
 * Whether the viewer follows this post's author (or authored it themselves).
 * Returns `true` when follow metadata is absent (e.g. partial fixtures) so
 * non-authenticated/stub inputs stay permissive.
 */
const isViewerOrFollowedAuthor = (
  post: AuthorWithOperations | null | undefined,
  viewerAddress: string | null
): boolean => {
  if (!post?.author) {
    return false;
  }

  const authorAddress = getAuthorAddress(post);

  if (viewerAddress && authorAddress === viewerAddress) {
    return true;
  }

  const operations = post.author.operations;

  if (!operations || typeof operations.isFollowedByMe !== "boolean") {
    return true;
  }

  return operations.isFollowedByMe;
};

const dedupeComments = (comments: readonly PostFragment[]): PostFragment[] => {
  const seen = new Set<string>();
  const out: PostFragment[] = [];

  for (const comment of comments) {
    const id = String(comment.id);

    if (seen.has(id)) {
      continue;
    }

    seen.add(id);
    out.push(comment);
  }

  return out;
};

interface ReplyLike {
  commentOn?: { id: unknown } | null;
  id: unknown;
}

/** Whether `post` answers `parent` itself, not just the same root post. */
export const isDirectReply = (
  post: ReplyLike | undefined,
  parent: ReplyLike | undefined
): boolean =>
  Boolean(post?.commentOn && parent) &&
  String(post?.commentOn?.id) === String(parent?.id);

export interface FollowingThreadRow extends TimelineItemFragment {
  /** True when the first visible comment answers a skipped intermediate reply. */
  hasGapBeforeFirstComment?: boolean;
  /** Loaded comments of this post that the row leaves out. */
  hiddenCommentCount?: number;
}

export interface GroupFollowingCommentThreadsOptions {
  /**
   * Signed-in viewer address. When provided, applies the X / Bluesky rule:
   * only self-threads and dialogues between followed accounts (or the viewer)
   * surface as comment threads — replies to unfollowed strangers are dropped.
   */
  viewerAddress?: string | null;
}

interface ThreadParts {
  comments: PostFragment[];
  rootPost: PostFragment;
}

/**
 * Extracts the root post and oldest-first reply chain for a single comment
 * entry (either from `item.comments[i]` or a standalone comment `item.primary`).
 */
const resolveCommentThreadParts = (
  rootCandidate: PostFragment,
  comment: PostFragment
): ThreadParts | null => {
  const ancestors = buildCommentAncestorChainTopToBottom(comment);
  const resolvedRoot =
    rootCandidate.id === comment.id
      ? (ancestors[0] ?? comment.commentOn ?? rootCandidate)
      : rootCandidate;

  if (!hasReferencedPostAuthor(resolvedRoot)) {
    return null;
  }

  const rootPost = asThreadPost(resolvedRoot);
  const rootId = String(rootPost.id);

  const comments = dedupeComments([
    ...ancestors
      .filter((ancestor) => String(ancestor.id) !== rootId)
      .map((ancestor) => asThreadPost(ancestor)),
    ...(String(comment.id) !== rootId ? [comment] : [])
  ]);

  return comments.length > 0 ? { comments, rootPost } : null;
};

/**
 * X / Bluesky Following rule for comment threads:
 * - Self-thread: author continuing their own post or own reply chain (as long
 *   as the viewer follows them or is them).
 * - Mutual-interest dialogue: comment author AND both the replied-to parent
 *   author and root author are followed by the viewer (or are the viewer).
 */
const shouldIncludeFollowingCommentChain = (
  rootPost: PostFragment,
  comments: readonly PostFragment[],
  viewerAddress: string | null
): boolean => {
  if (!viewerAddress || comments.length === 0) {
    return true;
  }

  const leaf = comments.at(-1);

  if (!leaf) {
    return false;
  }

  const parent =
    comments.length >= 2
      ? comments[comments.length - 2]
      : ((leaf.commentOn as PostFragment | null | undefined) ?? rootPost);

  // Self-thread: author replying to their own root post or continuing their own chain.
  if (
    isSameAuthor(leaf, rootPost) &&
    isSameAuthor(leaf, parent) &&
    isViewerOrFollowedAuthor(leaf, viewerAddress)
  ) {
    return true;
  }

  // Dialogue between two accounts the viewer follows (or involving the viewer).
  return (
    isViewerOrFollowedAuthor(leaf, viewerAddress) &&
    isViewerOrFollowedAuthor(parent, viewerAddress) &&
    isViewerOrFollowedAuthor(rootPost, viewerAddress)
  );
};

interface PostRow {
  chains: PostFragment[][];
  hasDirectPostOrRepost: boolean;
  item: TimelineItemFragment;
  reposts: TimelineItemFragment["reposts"];
  rootPost: PostFragment;
}

const sentAt = (post: PostFragment): number =>
  Date.parse(String(post.timestamp ?? "")) || 0;

const byAge = (left: PostFragment, right: PostFragment): number =>
  sentAt(left) - sentAt(right);

/**
 * Picks ONE coherent conversation branch under `rootPost`:
 * 1. If the author continued their own post (`self-thread`), show that thread
 *    (up to 2 consecutive direct links: `self1` or `self1 -> self2`).
 * 2. Otherwise take the newest qualifying comment:
 *    - If it replies to another comment (`parent -> leaf`), show that 2-post
 *      dialogue pair (`[parent, leaf]`).
 *    - If it replies directly to `rootPost`, show ONLY that single comment
 *      (`[leaf]`) — never stack two unrelated sibling comments in one row.
 */
const pickVisibleComments = (
  chains: readonly PostFragment[][],
  rootPost: PostFragment
): PostFragment[] => {
  if (chains.length === 0) {
    return [];
  }

  const sortedChains = chains.map((chain) => chain.toSorted(byAge));

  // Prefer an author self-thread attached directly to `rootPost`.
  let newestSelfLeaf: PostFragment | undefined;
  let newestSelfChain: PostFragment[] | undefined;

  for (const chain of sortedChains) {
    const first = chain[0];
    const last = chain.at(-1);

    if (
      first &&
      last &&
      isSameAuthor(first, rootPost) &&
      isSameAuthor(last, rootPost) &&
      isDirectReply(first, rootPost) &&
      (!newestSelfLeaf || sentAt(last) > sentAt(newestSelfLeaf))
    ) {
      newestSelfLeaf = last;
      newestSelfChain = chain;
    }
  }

  if (newestSelfChain && newestSelfLeaf) {
    const parent = newestSelfChain.find((candidate) =>
      isDirectReply(newestSelfLeaf, candidate)
    );

    if (parent && isSameAuthor(parent, rootPost)) {
      return [parent, newestSelfLeaf];
    }

    return [newestSelfLeaf];
  }

  // Otherwise pick the single newest qualifying leaf across all chains.
  const allComments = dedupeComments(sortedChains.flat());
  let newest: PostFragment | undefined;

  for (const chain of sortedChains) {
    const leaf = chain.at(-1);

    if (leaf && (!newest || sentAt(leaf) > sentAt(newest))) {
      newest = leaf;
    }
  }

  if (!newest) {
    return [];
  }

  const parent = allComments.find((candidate) =>
    isDirectReply(newest, candidate)
  );

  if (parent) {
    return [parent, newest];
  }

  return [newest];
};

const addToChains = (row: PostRow, comments: PostFragment[]): void => {
  const topLevelId = comments[0] ? String(comments[0].id) : null;

  if (topLevelId === null) {
    return;
  }

  const chain = row.chains.find(
    (existing) => String(existing[0]?.id) === topLevelId
  );

  if (!chain) {
    row.chains.push(comments);
    return;
  }

  const known = new Set(chain.map((comment) => String(comment.id)));
  chain.push(...comments.filter((comment) => !known.has(String(comment.id))));
};

const ensureRow = (
  rows: Map<string, PostRow>,
  rootPost: PostFragment,
  item: TimelineItemFragment,
  hasDirectPostOrRepost: boolean
): PostRow => {
  const rootId = String(rootPost.id);
  let row = rows.get(rootId);

  if (row) {
    if (hasDirectPostOrRepost) {
      row.hasDirectPostOrRepost = true;
    }
    // The timeline's own copy of the post is richer than an ancestor stub.
    if (
      String(row.item.primary.id) !== rootId &&
      String(item.primary.id) === rootId
    ) {
      row.item = { ...item, id: row.item.id };
      row.rootPost = rootPost;
    }
  } else {
    row = {
      chains: [],
      hasDirectPostOrRepost,
      item,
      reposts: [],
      rootPost
    };
    rows.set(rootId, row);
  }

  if (String(item.primary.id) === rootId && (item.reposts?.length ?? 0) > 0) {
    row.reposts = [...row.reposts, ...(item.reposts ?? [])];
  }

  return row;
};

/**
 * Single-pass Following timeline thread grouper:
 * - Splits bundled `item.comments` directly without an intermediate expand pass.
 * - Keeps every root post at its newest position with at most ONE coherent
 *   reply branch (self-thread, single direct reply, or `parent -> reply` pair).
 * - When `viewerAddress` is supplied, filters out comments on unfollowed
 *   strangers' posts (X / Bluesky rule) so Following stays focused on people
 *   the reader actually follows.
 */
export const groupFollowingCommentThreads = (
  items: readonly TimelineItemFragment[],
  options?: GroupFollowingCommentThreadsOptions
): FollowingThreadRow[] => {
  const viewerAddress = normalizeAddress(options?.viewerAddress);
  const rows = new Map<string, PostRow>();
  const seenCommentIds = new Set<string>();

  for (const item of items) {
    const bundledComments = item.comments ?? [];
    const hasReposts = (item.reposts?.length ?? 0) > 0;

    // 1. Plain post, or a comment that someone explicitly reposted (the reposter
    //    endorsed the comment itself, so it keeps its own standalone row).
    if (
      bundledComments.length === 0 &&
      (!item.primary.commentOn || hasReposts)
    ) {
      ensureRow(rows, item.primary, item, true);
      continue;
    }

    // 2. Standalone comment item (`item.primary.commentOn` set, no bundled comments).
    if (bundledComments.length === 0) {
      const commentId = String(item.primary.id);

      if (seenCommentIds.has(commentId)) {
        continue;
      }

      seenCommentIds.add(commentId);
      const parts = resolveCommentThreadParts(item.primary, item.primary);

      if (!parts) {
        continue;
      }

      if (
        !shouldIncludeFollowingCommentChain(
          parts.rootPost,
          parts.comments,
          viewerAddress
        )
      ) {
        continue;
      }

      const row = ensureRow(rows, parts.rootPost, item, false);
      addToChains(row, parts.comments);
      continue;
    }

    // 3. Timeline item carrying one or more bundled follow-graph comments under `item.primary`.
    let addedAnyComment = false;

    for (const comment of bundledComments) {
      const commentId = String(comment.id);

      if (seenCommentIds.has(commentId)) {
        continue;
      }

      seenCommentIds.add(commentId);
      const parts = resolveCommentThreadParts(item.primary, comment);

      if (!parts) {
        continue;
      }

      if (
        !shouldIncludeFollowingCommentChain(
          parts.rootPost,
          parts.comments,
          viewerAddress
        )
      ) {
        continue;
      }

      const row = ensureRow(rows, parts.rootPost, item, hasReposts);
      addToChains(row, parts.comments);
      addedAnyComment = true;
    }

    // If all bundled comments were filtered out, still preserve the root post if
    // it was reposted or authored by someone the viewer follows directly.
    if (
      !addedAnyComment &&
      (hasReposts ||
        (viewerAddress !== null &&
          isViewerOrFollowedAuthor(item.primary, viewerAddress)))
    ) {
      ensureRow(rows, item.primary, item, true);
    }
  }

  const out: FollowingThreadRow[] = [];

  for (const {
    chains,
    hasDirectPostOrRepost,
    item,
    reposts,
    rootPost
  } of rows.values()) {
    const comments = pickVisibleComments(chains, rootPost);

    if (comments.length === 0 && !hasDirectPostOrRepost) {
      continue;
    }

    const totalLoadedComments = dedupeComments(chains.flat()).length;
    const hiddenCommentCount = Math.max(
      0,
      totalLoadedComments - comments.length
    );
    const hasGapBeforeFirstComment =
      comments.length > 0 && !isDirectReply(comments[0], rootPost);

    out.push({
      ...item,
      comments,
      hasGapBeforeFirstComment,
      hiddenCommentCount,
      primary: rootPost,
      reposts: dedupeRepostsById(reposts)
    });
  }

  return out;
};

export default groupFollowingCommentThreads;
