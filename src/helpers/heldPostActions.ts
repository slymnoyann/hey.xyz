import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { accountStore } from "@/store/persisted/useAccountStore";

/**
 * The indexer answers from replicas that lag behind each other: after the
 * viewer acts, one response may already include the action and the next one
 * may not. Whatever the viewer just did is therefore held for a while, and
 * every network payload is corrected before it reaches the cache.
 */
export const HELD_POST_ACTION_MS = 120_000;

export type HeldCountField =
  | "bookmarks"
  | "collects"
  | "comments"
  | "quotes"
  | "reposts"
  | "tips"
  | "upvotes";

export type HeldFlagField =
  | "hasBookmarked"
  | "hasCommented"
  | "hasQuoted"
  | "hasReposted"
  | "hasSimpleCollected"
  | "hasTipped"
  | "hasUpvoted";

const FLAG_BY_COUNT: Record<HeldCountField, HeldFlagField> = {
  bookmarks: "hasBookmarked",
  collects: "hasSimpleCollected",
  comments: "hasCommented",
  quotes: "hasQuoted",
  reposts: "hasReposted",
  tips: "hasTipped",
  upvotes: "hasUpvoted"
};

interface HeldAction {
  account: string | undefined;
  active: boolean;
  count: number;
  expiresAt: number;
}

type HeldPost = Partial<Record<HeldCountField, HeldAction>>;

const heldByPostId = new Map<string, HeldPost>();

const currentAccountAddress = (): string | undefined =>
  accountStore.getState().currentAccount?.address;

/**
 * `active` true: the count may not fall below `count` and the viewer's flag
 * stays on. `active` false: the count may not rise above it, flag stays off.
 */
export const holdPostAction = (
  postId: string,
  field: HeldCountField,
  active: boolean,
  count: number
): void => {
  if (!postId) {
    return;
  }

  heldByPostId.set(postId, {
    ...heldByPostId.get(postId),
    [field]: {
      account: currentAccountAddress(),
      active,
      count: sanitizePostStatCount(count),
      expiresAt: Date.now() + HELD_POST_ACTION_MS
    }
  });
};

export const releasePostAction = (
  postId: string,
  field: HeldCountField
): void => {
  const held = heldByPostId.get(postId);
  if (!held) {
    return;
  }

  const { [field]: _released, ...rest } = held;

  if (Object.keys(rest).length === 0) {
    heldByPostId.delete(postId);
  } else {
    heldByPostId.set(postId, rest);
  }
};

export const resetHeldPostActionsForTests = (): void => heldByPostId.clear();

const pruneExpired = (now: number, account: string | undefined): void => {
  for (const [postId, held] of heldByPostId) {
    for (const [field, action] of Object.entries(held)) {
      if (action.expiresAt <= now || action.account !== account) {
        releasePostAction(postId, field as HeldCountField);
      }
    }
  }
};

const holdCount = (value: unknown, action: HeldAction): unknown => {
  if (value === undefined) {
    return value;
  }

  const count = sanitizePostStatCount(value as number | null);

  return action.active
    ? Math.max(count, action.count)
    : Math.min(count, action.count);
};

const holdFlag = (value: unknown, active: boolean): unknown => {
  if (typeof value === "boolean") {
    return active;
  }

  if (value && typeof value === "object" && "optimistic" in value) {
    return active
      ? { ...value, optimistic: true }
      : { ...value, onChain: false, optimistic: false };
  }

  return value;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const correctPost = (
  post: Record<string, unknown>,
  held: HeldPost
): Record<string, unknown> => {
  const next = { ...post };
  const stats = isRecord(post.stats) ? { ...post.stats } : null;
  const operations = isRecord(post.operations) ? { ...post.operations } : null;

  for (const [field, action] of Object.entries(held)) {
    const flag = FLAG_BY_COUNT[field as HeldCountField];

    if (stats && field in stats) {
      stats[field] = holdCount(stats[field], action);
    }

    if (operations && flag in operations) {
      operations[flag] = holdFlag(operations[flag], action.active);
    }
  }

  if (stats) {
    next.stats = stats;
  }

  if (operations) {
    next.operations = operations;
  }

  return next;
};

const correctNode = (node: unknown): unknown => {
  if (Array.isArray(node)) {
    let nextItems: unknown[] | null = null;

    for (const [index, item] of node.entries()) {
      const corrected = correctNode(item);
      if (corrected !== item) {
        nextItems ??= [...node];
        nextItems[index] = corrected;
      }
    }

    return nextItems ?? node;
  }

  if (!isRecord(node)) {
    return node;
  }

  let next = node;

  for (const [key, value] of Object.entries(node)) {
    if (typeof value !== "object" || value === null) {
      continue;
    }

    const corrected = correctNode(value);
    if (corrected !== value) {
      next = next === node ? { ...node } : next;
      next[key] = corrected;
    }
  }

  const held =
    typeof node.id === "string" ? heldByPostId.get(node.id) : undefined;

  return held && (isRecord(node.stats) || isRecord(node.operations))
    ? correctPost(next, held)
    : next;
};

/** Returns the payload untouched (same reference) when nothing is held. */
export const applyHeldPostActions = <T>(data: T): T => {
  if (heldByPostId.size === 0) {
    return data;
  }

  pruneExpired(Date.now(), currentAccountAddress());

  return heldByPostId.size === 0 ? data : (correctNode(data) as T);
};
