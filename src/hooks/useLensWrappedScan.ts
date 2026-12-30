import { useApolloClient } from "@apollo/client";
import { useCallback, useEffect, useState } from "react";
import {
  LENS_WRAPPED_CACHE_MS,
  LENS_WRAPPED_REACTION_BATCH,
  LENS_WRAPPED_REACTION_WORKERS,
  LENS_WRAPPED_SCAN_CEILING,
  LENS_WRAPPED_SUPPORTER_CEILING
} from "@/data/lensWrapped";
import { toTimestampMs } from "@/helpers/analytics/accountAnalyticsRange";
import {
  type LensWrappedItem,
  type LensWrappedItemKind,
  type LensWrappedReport,
  summarizeLensWrappedScan
} from "@/helpers/lensWrapped/buildLensWrapped";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import { gql } from "@/indexer/lazyGql";

/**
 * Only what the card needs: no media, no operations. Every app on Lens counts,
 * not only Hey: it is the account's year on Lens.
 */
const LENS_WRAPPED_POSTS = gql`
  query LensWrappedPosts($request: PostsRequest!) {
    posts(request: $request) {
      items {
        ... on Post {
          id
          timestamp
          app {
            metadata {
              name
            }
          }
          feed {
            group {
              address
              metadata {
                name
              }
            }
          }
          commentOn {
            author {
              address
              username {
                localName
              }
            }
          }
          quoteOf {
            id
          }
          stats {
            upvotes: reactions(request: { type: UPVOTE })
            tips
          }
          metadata {
            ... on TextOnlyMetadata {
              content
            }
            ... on ImageMetadata {
              content
            }
            ... on VideoMetadata {
              content
            }
            ... on ArticleMetadata {
              content
            }
            ... on LinkMetadata {
              content
            }
            ... on AudioMetadata {
              content
            }
            ... on LivestreamMetadata {
              content
            }
          }
        }
        ... on Repost {
          id
          timestamp
        }
      }
      pageInfo {
        next
      }
    }
  }
`;

interface WrappedPostRow {
  __typename?: string;
  app?: { metadata?: { name?: unknown } | null } | null;
  commentOn?: {
    author?: {
      address?: unknown;
      username?: { localName?: unknown } | null;
    } | null;
  } | null;
  feed?: {
    group?: {
      address?: unknown;
      metadata?: { name?: unknown } | null;
    } | null;
  } | null;
  id?: unknown;
  metadata?: { content?: unknown } | null;
  quoteOf?: { id?: unknown } | null;
  stats?: {
    tips?: number | null;
    upvotes?: number | null;
  } | null;
  timestamp?: unknown;
}

interface WrappedPostsPayload {
  posts?: {
    items?: WrappedPostRow[] | null;
    pageInfo?: { next?: unknown } | null;
  } | null;
}

/**
 * One scan per kind, run side by side: the indexer pages each kind on its own
 * cursor, so four streams finish in the time of the longest one.
 */
const STREAMS = [
  { kind: "post", postType: "ROOT" },
  { kind: "comment", postType: "COMMENT" },
  { kind: "quote", postType: "QUOTE" },
  { kind: "repost", postType: "REPOST" }
] as const satisfies readonly {
  kind: LensWrappedItemKind;
  postType: string;
}[];

export type LensWrappedStatus = "error" | "idle" | "loading" | "ready";

export interface LensWrappedScan {
  /** True only when the runaway guard stopped the scan before the oldest item. */
  didHitCeiling: boolean;
  /** Present only once every stream has finished: never a partial card. */
  report: LensWrappedReport | null;
  retry: () => void;
  /** Items read so far, for the progress bar. */
  scanned: number;
  status: LensWrappedStatus;
}

interface FinishedScan {
  didHitCeiling: boolean;
  report: LensWrappedReport;
  savedAt: number;
}

type ScanState = Omit<LensWrappedScan, "retry">;

const IDLE: ScanState = {
  didHitCeiling: false,
  report: null,
  scanned: 0,
  status: "idle"
};

// v2: periods gained topSupporter and lost persona and collects.
const STORAGE_PREFIX = "hey.lens-wrapped.v2";

const storageKey = (address: string, year: number) =>
  `${STORAGE_PREFIX}:${address.toLowerCase()}:${year}`;

/** Finished scans of this session, so going back never rescans. */
const finishedScans = new Map<string, FinishedScan>();

const readFinishedScan = (key: string): FinishedScan | null => {
  const now = Date.now();
  const inMemory = finishedScans.get(key);

  if (inMemory && now - inMemory.savedAt < LENS_WRAPPED_CACHE_MS) {
    return inMemory;
  }

  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as FinishedScan) : null;

    if (
      parsed?.report?.year &&
      parsed.report.allTime &&
      now - parsed.savedAt < LENS_WRAPPED_CACHE_MS
    ) {
      finishedScans.set(key, parsed);
      return parsed;
    }
  } catch {
    // A broken or blocked entry is a cache miss.
  }

  return null;
};

const writeFinishedScan = (key: string, scan: FinishedScan) => {
  finishedScans.set(key, scan);

  try {
    window.localStorage.setItem(key, JSON.stringify(scan));
  } catch {
    // Storage full or blocked: the in-memory copy still serves this session.
  }
};

const forgetFinishedScan = (key: string) => {
  finishedScans.delete(key);

  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing to forget.
  }
};

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

interface ReactionRow {
  items?: {
    account?: {
      address?: unknown;
      username?: { localName?: unknown } | null;
    } | null;
  }[];
}

/**
 * Who liked each item, ten items per request: the Lens API allows at most ten
 * top-level fields in one query. Only the first page of likers is read, which
 * covers all but a handful of posts and is plenty to find a top supporter.
 */
const buildReactionsQuery = (postIds: readonly string[]) =>
  gql`
    query LensWrappedSupporters {
      ${postIds
        .map(
          (postId, index) =>
            `p${index}: postReactions(request: { post: ${JSON.stringify(postId)}, filter: { anyOf: [UPVOTE] }, pageSize: FIFTY }) { items { account { address username { localName } } } }`
        )
        .join("\n")}
    }
  `;

const POST_ID_PATTERN = /^[0-9a-zA-Z_-]+$/;

const toItem = (
  row: WrappedPostRow,
  kind: LensWrappedItemKind,
  self: string
): LensWrappedItem => {
  const author = row.commentOn?.author;
  const authorAddress = readString(author?.address)?.toLowerCase();
  const groupAddress = readString(row.feed?.group?.address);
  const groupName = readString(row.feed?.group?.metadata?.name);

  return {
    app: readString(row.app?.metadata?.name),
    community:
      groupAddress && groupName
        ? { address: groupAddress.toLowerCase(), name: groupName }
        : null,
    content: readString(row.metadata?.content),
    kind,
    likedBy: [],
    replyTo:
      authorAddress && authorAddress !== self
        ? readString(author?.username?.localName)
        : null,
    timestampMs: toTimestampMs(row.timestamp),
    tips: sanitizePostStatCount(row.stats?.tips),
    upvotes: sanitizePostStatCount(row.stats?.upvotes)
  };
};

/**
 * Reads everything the account published on Lens and summarises it once the
 * last page is in. Finished scans are kept for an hour on this device.
 */
export const useLensWrappedScan = (
  address: string | undefined,
  year: number
): LensWrappedScan => {
  const apolloClient = useApolloClient();
  const [scan, setScan] = useState<ScanState>(IDLE);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    if (address) {
      forgetFinishedScan(storageKey(address, year));
    }

    setAttempt((current) => current + 1);
  }, [address, year]);

  useEffect(() => {
    // Read so a retry re-runs the scan.
    void attempt;

    if (!address) {
      setScan(IDLE);
      return;
    }

    const key = storageKey(address, year);
    const cached = readFinishedScan(key);

    if (cached) {
      setScan({
        didHitCeiling: cached.didHitCeiling,
        report: cached.report,
        scanned: 0,
        status: "ready"
      });
      return;
    }

    const self = address.toLowerCase();
    const controller = new AbortController();
    const items: LensWrappedItem[] = [];
    const seen = new Set<string>();
    let isActive = true;
    let didHitCeiling = false;
    // Items waiting for their likers, and how many were queued in all.
    const reactionQueue: { id: string; item: LensWrappedItem }[] = [];
    let queuedForReactions = 0;
    let streamsDone = false;
    let wakeWorkers: (() => void) | null = null;
    const wake = () => {
      wakeWorkers?.();
      wakeWorkers = null;
    };

    setScan({ ...IDLE, status: "loading" });

    const runStream = async ({
      kind,
      postType
    }: (typeof STREAMS)[number]): Promise<void> => {
      let cursor: string | null = null;

      do {
        const result: { data?: WrappedPostsPayload } =
          await apolloClient.query<WrappedPostsPayload>({
            context: {
              fetchOptions: { signal: controller.signal },
              queryDeduplication: false
            },
            fetchPolicy: "no-cache",
            query: LENS_WRAPPED_POSTS,
            variables: {
              request: {
                filter: { authors: [address], postTypes: [postType] },
                pageSize: "FIFTY",
                ...(cursor ? { cursor } : {})
              }
            }
          });

        if (!isActive) {
          return;
        }

        const rows = result.data?.posts?.items ?? [];
        const next = result.data?.posts?.pageInfo?.next;
        cursor = typeof next === "string" && next.length > 0 ? next : null;

        for (const row of rows) {
          if (typeof row.id !== "string" || seen.has(row.id)) {
            continue;
          }

          seen.add(row.id);
          const item = toItem(row, kind, self);
          items.push(item);

          if (
            item.kind !== "repost" &&
            item.upvotes > 0 &&
            POST_ID_PATTERN.test(row.id) &&
            queuedForReactions < LENS_WRAPPED_SUPPORTER_CEILING
          ) {
            queuedForReactions += 1;
            reactionQueue.push({ id: row.id, item });
          }
        }

        if (items.length >= LENS_WRAPPED_SCAN_CEILING) {
          didHitCeiling = didHitCeiling || cursor !== null;
          return;
        }

        wake();
        setScan((current) => ({ ...current, scanned: items.length }));

        if (rows.length === 0) {
          return;
        }
      } while (cursor && isActive);
    };

    // Likers are read while the posts are still paging, so the extra requests
    // mostly hide behind the longest post stream.
    const runReactionWorker = async (): Promise<void> => {
      while (isActive) {
        const batch = reactionQueue.splice(0, LENS_WRAPPED_REACTION_BATCH);

        if (batch.length === 0) {
          if (streamsDone) {
            return;
          }

          await new Promise<void>((resolve) => {
            const previous = wakeWorkers;
            wakeWorkers = () => {
              previous?.();
              resolve();
            };
          });
          continue;
        }

        let result: { data?: Record<string, ReactionRow | null> };

        try {
          result = await apolloClient.query<Record<string, ReactionRow | null>>(
            {
              context: {
                fetchOptions: { signal: controller.signal },
                queryDeduplication: false
              },
              fetchPolicy: "no-cache",
              query: buildReactionsQuery(batch.map((entry) => entry.id))
            }
          );
        } catch {
          // A failed batch only thins the sample the top supporter is
          // picked from; it never fails the card.
          continue;
        }

        batch.forEach(({ item }, index) => {
          const likers = result.data?.[`p${index}`]?.items ?? [];
          const names: string[] = [];

          for (const liker of likers) {
            const likerAddress = readString(
              liker.account?.address
            )?.toLowerCase();
            const name = readString(liker.account?.username?.localName);

            if (name && likerAddress !== self) {
              names.push(name);
            }
          }

          item.likedBy = names;
        });
      }
    };

    const run = async () => {
      try {
        const workers = Array.from(
          { length: LENS_WRAPPED_REACTION_WORKERS },
          runReactionWorker
        );
        await Promise.all(STREAMS.map(runStream));
        streamsDone = true;
        wake();
        await Promise.all(workers);

        if (!isActive) {
          return;
        }

        const finished: FinishedScan = {
          didHitCeiling,
          report: summarizeLensWrappedScan(items, year),
          savedAt: Date.now()
        };

        writeFinishedScan(key, finished);
        setScan({
          didHitCeiling,
          report: finished.report,
          scanned: items.length,
          status: "ready"
        });
      } catch (error) {
        if (!isActive || controller.signal.aborted) {
          return;
        }

        console.error("[lens-wrapped] scan failed", error);
        streamsDone = true;
        wake();
        controller.abort();
        setScan({ ...IDLE, scanned: items.length, status: "error" });
      }
    };

    void run();

    return () => {
      isActive = false;
      streamsDone = true;
      wake();
      controller.abort();
    };
  }, [address, apolloClient, attempt, year]);

  return { ...scan, retry };
};

export default useLensWrappedScan;
