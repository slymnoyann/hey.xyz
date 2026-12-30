import { createTrackedStore } from "@/store/createTrackedStore";

/**
 * Inbox UI state that lives for the page session only. The inbox API has no
 * read receipts, so "unread" means "changed since this tab last saw it":
 * the first inbox load is the baseline, and opening a conversation marks it
 * read. Nothing is written to storage, so no record of who the reader talks
 * to outlives the tab or survives sign-out.
 */
interface ChatInboxState {
  /** Newest `updated` seen per `owner:peer`. */
  seen: Record<string, number>;
  /** Owners whose first inbox load has set the baseline. */
  baselined: Record<string, true>;
  showNewChat: boolean;
  /** Unread conversations and requests, for the Messages nav badge. */
  unreadCount: number;
}

const { store, useStore: useChatInboxStore } =
  createTrackedStore<ChatInboxState>(() => ({
    baselined: {},
    seen: {},
    showNewChat: false,
    unreadCount: 0
  }));

const seenKey = (owner: string, peer: string) =>
  `${owner.toLowerCase()}:${peer.toLowerCase()}`;

/**
 * Everything in the first inbox load of a session counts as read — except
 * message requests. A request is someone writing for the first time; it
 * stays unread until it is opened, or it would never be noticed.
 */
export const baselineChatInbox = (
  owner: string,
  threads: readonly { peer: string; request?: boolean; updated: number }[]
): void => {
  const state = store.getState();

  if (state.baselined[owner.toLowerCase()]) {
    return;
  }

  const seen = { ...state.seen };

  for (const thread of threads) {
    if (thread.request) {
      continue;
    }

    const key = seenKey(owner, thread.peer);
    seen[key] = Math.max(seen[key] ?? 0, thread.updated);
  }

  store.setState({
    baselined: { ...state.baselined, [owner.toLowerCase()]: true },
    seen
  });
};

export const markChatSeen = (
  owner: string,
  peer: string,
  updated: number
): void => {
  const key = seenKey(owner, peer);
  const { seen } = store.getState();

  if ((seen[key] ?? 0) >= updated) {
    return;
  }

  store.setState({ seen: { ...seen, [key]: updated } });
};

export const isChatUnread = (
  seen: Record<string, number>,
  owner: string,
  thread: { peer: string; updated: number }
): boolean => thread.updated > (seen[seenKey(owner, thread.peer)] ?? 0);

/** Current read markers, for code outside React. */
export const getChatInboxSeen = (): Record<string, number> =>
  store.getState().seen;

export const setShowNewChat = (showNewChat: boolean): void =>
  store.setState({ showNewChat });

export const setChatUnreadCount = (unreadCount: number): void => {
  if (store.getState().unreadCount !== unreadCount) {
    store.setState({ unreadCount });
  }
};

/** Signing out or switching accounts must not carry a badge across. */
export const resetChatInboxState = (): void =>
  store.setState({ baselined: {}, seen: {}, unreadCount: 0 });

export { useChatInboxStore };
