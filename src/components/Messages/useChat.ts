import {
  type QueryClient,
  useQuery,
  useQueryClient
} from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import {
  ChatAccountChangedError,
  ChatAuthError,
  type ChatMessage,
  type ChatThread,
  type ChatThreadSummary
} from "./chatClient";
import { chatClient } from "./chatSession";

/** The inbox has no push channel: poll while the page is visible. */
const THREADS_POLL_MS = 10_000;
const THREAD_POLL_MS = 4000;

const shouldRetry = (failureCount: number, error: unknown) =>
  !(error instanceof ChatAuthError) &&
  !(error instanceof ChatAccountChangedError) &&
  failureCount < 2;

export const chatThreadsKey = (owner: string) =>
  ["chat", owner, "threads"] as const;
export const chatThreadKey = (owner: string, peer: string) =>
  ["chat", owner, "thread", peer] as const;

/** A prefetched conversation counts as fresh for this long. */
const THREAD_PREFETCH_STALE_MS = 10_000;

/**
 * Starts loading a conversation the reader is about to open (hover, focus or
 * touch on its row), so the inbox round trip overlaps the navigation.
 */
export const prefetchChatThread = (
  queryClient: QueryClient,
  owner: string,
  peer: string
) =>
  queryClient
    .prefetchQuery({
      queryFn: () => chatClient.thread(peer),
      queryKey: chatThreadKey(owner, peer),
      staleTime: THREAD_PREFETCH_STALE_MS
    })
    .catch(() => {
      // The conversation's own query reports failures when it opens.
    });

interface ChatThreadsOptions {
  enabled?: boolean;
  /** Poll interval; the inbox page uses the default. */
  intervalMs?: number;
}

export const useChatThreads = (
  owner: null | string,
  { enabled = true, intervalMs = THREADS_POLL_MS }: ChatThreadsOptions = {}
) =>
  useQuery<ChatThreadSummary[]>({
    enabled: Boolean(owner) && enabled,
    queryFn: async () => (await chatClient.threads()) ?? [],
    queryKey: chatThreadsKey(owner ?? ""),
    // A sign-in problem will not fix itself by asking again every few
    // seconds; the inbox page offers the way back.
    refetchInterval: (query) =>
      query.state.error instanceof ChatAuthError ? false : intervalMs,
    retry: shouldRetry
  });

export interface PendingChatMessage extends ChatMessage {
  failed?: boolean;
  /** The sender's own copy of an image being sent, as an object URL. */
  localUrl?: string;
}

/**
 * One conversation: the newest page polled, older pages kept as the user loads
 * them, and messages being sent shown until the inbox lists them. Mount it
 * with a `key` of owner and peer so another conversation starts clean.
 */
export const useChatThread = (owner: null | string, peer: string) => {
  const queryClient = useQueryClient();
  const [olderPages, setOlderPages] = useState<ChatMessage[][]>([]);
  const [nextBefore, setNextBefore] = useState<null | number | undefined>();
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [pending, setPending] = useState<PendingChatMessage[]>([]);

  const query = useQuery<ChatThread | null>({
    enabled: Boolean(owner && peer),
    queryFn: () => chatClient.thread(peer),
    queryKey: chatThreadKey(owner ?? "", peer),
    refetchInterval: THREAD_POLL_MS,
    retry: shouldRetry,
    // A conversation prefetched from its row a moment ago is current: polling
    // keeps it fresh, so opening it does not ask the inbox again at once.
    staleTime: THREAD_POLL_MS
  });

  const thread = query.data ?? null;
  const olderCursor =
    nextBefore === undefined ? (thread?.nextBefore ?? null) : nextBefore;

  const loadOlder = useCallback(async () => {
    if (olderCursor === null || isLoadingOlder) {
      return;
    }

    setIsLoadingOlder(true);

    try {
      const page = await chatClient.thread(peer, olderCursor);
      setOlderPages((pages) => [page?.messages ?? [], ...pages]);
      setNextBefore(page?.nextBefore ?? null);
    } finally {
      setIsLoadingOlder(false);
    }
  }, [isLoadingOlder, olderCursor, peer]);

  const refresh = useCallback(async () => {
    if (!owner) {
      return;
    }

    await Promise.all([
      queryClient.invalidateQueries({ queryKey: chatThreadKey(owner, peer) }),
      queryClient.invalidateQueries({ queryKey: chatThreadsKey(owner) })
    ]);
  }, [owner, peer, queryClient]);

  const messages = useMemo(() => {
    const seen = new Set<string>();
    const ordered: PendingChatMessage[] = [];

    for (const message of [...olderPages.flat(), ...(thread?.messages ?? [])]) {
      if (!seen.has(message.id)) {
        seen.add(message.id);
        ordered.push(message);
      }
    }

    for (const message of pending) {
      if (!seen.has(message.id)) {
        ordered.push(message);
      }
    }

    return ordered;
  }, [olderPages, pending, thread?.messages]);

  return {
    canLoadOlder: olderCursor !== null,
    error: query.error,
    isLoading: query.isPending && Boolean(owner),
    isLoadingOlder,
    loadOlder,
    messages,
    refresh,
    setPending,
    thread
  };
};
