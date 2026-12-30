import { useEffect, useMemo, useRef } from "react";
import { useDocumentVisibility } from "@/hooks/useDocumentVisibility";
import { useAccountsBulkQuery } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { normalizeChatAddress } from "./chatClient";
import {
  baselineChatInbox,
  isChatUnread,
  resetChatInboxState,
  setChatUnreadCount,
  useChatInboxStore
} from "./chatInboxState";
import { visibleChatThreads } from "./chatPresentation";
import { useChatThreads } from "./useChat";

/**
 * How often a signed-in tab checks the inbox while the reader is elsewhere
 * on Hey. The inbox page itself polls every 10 s.
 */
const PRESENCE_POLL_MS = 30_000;

/**
 * Keeps the reader's DM inbox reachable while Hey is open, and feeds the
 * Messages badge.
 *
 * The hosted inbox only hands a first message over while the recipient's
 * inbox session is active: it collects the sender's offer, joins the direct
 * channel, and only then lists the conversation as a request. Hey opened
 * that session only on the Messages page, so someone who never went there
 * never received anything, and the sender's first message waited forever.
 * Polling the thread list while the tab is visible keeps the session alive,
 * lets delivery finish, and tells the reader something arrived.
 */
const ChatInboxPresence = () => {
  const address = useAccountStore().currentAccount?.address;
  const owner = address ? normalizeChatAddress(address) : null;
  const isVisible = useDocumentVisibility();
  const { seen } = useChatInboxStore();
  const { data: threads } = useChatThreads(owner, {
    enabled: isVisible,
    intervalMs: PRESENCE_POLL_MS
  });
  const peers = useMemo(
    () => (threads ?? []).map((thread) => thread.peer),
    [threads]
  );
  const { data: accountsData, loading: isLookingUp } = useAccountsBulkQuery({
    fetchPolicy: "cache-first",
    skip: peers.length === 0,
    variables: { request: { addresses: peers } }
  });

  const previousOwnerRef = useRef(owner);

  // Only a real change of account clears the markers; mounting must not
  // forget what the Messages page already marked read.
  useEffect(() => {
    if (previousOwnerRef.current !== owner) {
      previousOwnerRef.current = owner;
      resetChatInboxState();
    }
  }, [owner]);

  useEffect(() => {
    if (owner && threads) {
      baselineChatInbox(owner, threads);
    }
  }, [owner, threads]);

  useEffect(() => {
    if (!owner || !threads) {
      setChatUnreadCount(0);
      return;
    }

    const accounts = new Map(
      (accountsData?.accountsBulk ?? []).map((account) => [
        normalizeChatAddress(account.address),
        account
      ])
    );
    // Blocked accounts never light the badge, either way round.
    const visible = visibleChatThreads(
      threads,
      (peer) => accounts.get(normalizeChatAddress(peer)),
      isLookingUp
    );

    setChatUnreadCount(
      visible.filter((thread) => isChatUnread(seen, owner, thread)).length
    );
  }, [accountsData, isLookingUp, owner, seen, threads]);

  useEffect(() => () => setChatUnreadCount(0), []);

  return null;
};

export default ChatInboxPresence;
