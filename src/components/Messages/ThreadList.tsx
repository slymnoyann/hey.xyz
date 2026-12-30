import { useApolloClient } from "@apollo/client";
import { ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";
import { PlusIcon } from "@heroicons/react/24/solid";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import Skeleton from "@/components/Shared/Skeleton";
import {
  AvatarImage,
  Button,
  ErrorMessage,
  Tabs
} from "@/components/Shared/UI";
import { DEFAULT_AVATAR, TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import formatRelativeOrAbsolute from "@/helpers/datetime/formatRelativeOrAbsolute";
import { NUMERIC_CLASS } from "@/helpers/designSystem";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { seedAccountInApolloCache } from "@/helpers/seedApolloNavigationCache";
import { SURFACE_HOVER_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import {
  AccountDocument,
  type AccountFragment,
  useAccountsBulkQuery
} from "@/indexer/generated";
import ChatAuthPrompt from "./ChatAuthPrompt";
import {
  ChatAuthError,
  type ChatThreadSummary,
  normalizeChatAddress
} from "./chatClient";
import {
  baselineChatInbox,
  isChatUnread,
  setShowNewChat,
  useChatInboxStore
} from "./chatInboxState";
import {
  chatBlockOf,
  shortChatAddress,
  visibleChatThreads
} from "./chatPresentation";
import { chatClient } from "./chatSession";
import { prefetchChatThread, useChatThreads } from "./useChat";

interface ThreadRowProps {
  account?: AccountFragment;
  owner: string;
  thread: ChatThreadSummary;
  unread: boolean;
}

const ThreadRow = ({ account, owner, thread, unread }: ThreadRowProps) => {
  const { locale, t } = useLocale();
  const queryClient = useQueryClient();
  const peer = normalizeChatAddress(thread.peer);
  const prefetch = () => prefetchChatThread(queryClient, owner, peer);
  const info = account ? getAccount(account) : null;
  // Accounts without a Lens handle get a `#0x…` stand-in; show none.
  const handle = account?.username ? info?.username : null;
  // Only Lens names the peer; the inbox's own label comes from the sender
  // and could pose as someone else.
  const name = info?.name || shortChatAddress(peer);
  const updated = thread.updated ? new Date(thread.updated) : null;

  return (
    <li>
      <Link
        className={cn(
          "flex min-h-[4.5rem] items-center gap-3 px-4 py-3 md:px-5",
          SURFACE_HOVER_CLASS,
          FOCUS_RING_CLASS
        )}
        onFocus={prefetch}
        onPointerDown={prefetch}
        onPointerEnter={prefetch}
        to={`/messages/${peer}`}
      >
        <AvatarImage
          alt=""
          className="size-12 shrink-0 rounded-avatar"
          height={48}
          src={
            account
              ? getAvatar(account, TRANSFORMS.AVATAR_TINY)
              : DEFAULT_AVATAR
          }
          width={48}
        />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <AccountNameWithPremiumBadge
              address={peer}
              className="min-w-0 shrink text-base text-text-primary"
              name={name}
            />
            {handle ? (
              <span className="min-w-0 shrink-[2] truncate text-sm text-text-tertiary">
                @{handle}
              </span>
            ) : null}
            {updated ? (
              <time
                className={cn(
                  "ml-auto shrink-0 pl-2 text-xs",
                  NUMERIC_CLASS,
                  unread
                    ? "font-semibold text-brand-text"
                    : "text-text-tertiary"
                )}
                dateTime={updated.toISOString()}
                title={updated.toLocaleString(locale)}
              >
                {formatRelativeOrAbsolute(updated, locale)}
              </time>
            ) : null}
          </div>
          <div className="mt-0.5 flex min-w-0 items-center gap-2">
            {thread.request ? (
              <span className="shrink-0 rounded-full bg-brand-500/10 px-2 py-0.5 font-semibold text-brand-text text-xs">
                {t("messages.request")}
              </span>
            ) : null}
            <p
              className={cn(
                "min-w-0 flex-1 truncate text-sm",
                unread ? "font-medium text-text-primary" : "text-text-secondary"
              )}
            >
              {thread.preview || t("messages.noPreview")}
            </p>
            {unread ? (
              <>
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full bg-brand-500"
                />
                <span className="sr-only">{t("messages.unread")}</span>
              </>
            ) : null}
          </div>
        </div>
      </Link>
    </li>
  );
};

type InboxTab = "chats" | "requests";

const CountPill = ({ count }: { count: number }) =>
  count > 0 ? (
    <span
      className={cn(
        "ml-1.5 rounded-full bg-brand-500 px-1.5 py-px font-semibold text-white text-xs",
        NUMERIC_CLASS
      )}
    >
      {count}
    </span>
  ) : null;

interface ThreadListProps {
  owner: string;
}

const ThreadList = ({ owner }: ThreadListProps) => {
  const { t } = useLocale();
  const { data: threads, error, isPending, refetch } = useChatThreads(owner);
  const { baselined, seen } = useChatInboxStore();
  const [chosenTab, setChosenTab] = useState<InboxTab | null>(null);
  const peers = useMemo(
    () => (threads ?? []).map((thread) => thread.peer),
    [threads]
  );
  const {
    data: accountsData,
    loading: isLookingUpAccounts,
    previousData: previousAccountsData
  } = useAccountsBulkQuery({
    fetchPolicy: "cache-first",
    skip: peers.length === 0,
    variables: { request: { addresses: peers } }
  });
  const accountsByAddress = useMemo(
    () =>
      new Map(
        ((accountsData ?? previousAccountsData)?.accountsBulk ?? []).map(
          (account) => [normalizeChatAddress(account.address), account]
        )
      ),
    [accountsData, previousAccountsData]
  );
  const declinedRef = useRef(new Set<string>());
  const apolloClient = useApolloClient();

  // The conversation screen waits for the peer's account (it decides whether
  // a block applies). The list already has it: seed the cache so opening a
  // conversation skips that Lens round trip.
  // It asks by the lowercase address the inbox uses, which the shared seed
  // (keyed by the checksummed address) does not answer.
  useEffect(() => {
    for (const account of accountsData?.accountsBulk ?? []) {
      seedAccountInApolloCache(apolloClient, account);

      try {
        apolloClient.writeQuery({
          data: { account },
          query: AccountDocument,
          variables: {
            request: { address: normalizeChatAddress(account.address) }
          }
        });
      } catch {
        // An incomplete account only costs the network lookup it saved.
      }
    }
  }, [accountsData, apolloClient]);

  // A request from someone the reader blocked is declined, so the inbox
  // drops it for good instead of only hiding it here.
  useEffect(() => {
    for (const thread of threads ?? []) {
      const peer = normalizeChatAddress(thread.peer);

      if (
        !thread.request ||
        declinedRef.current.has(peer) ||
        chatBlockOf(accountsByAddress.get(peer)) !== "blockedByMe"
      ) {
        continue;
      }

      declinedRef.current.add(peer);
      chatClient
        .ignore(peer)
        .then(() => refetch())
        .catch(() => {
          // Still hidden below; the next visit tries again.
          declinedRef.current.delete(peer);
        });
    }
  }, [accountsByAddress, refetch, threads]);

  useEffect(() => {
    if (threads) {
      baselineChatInbox(owner, threads);
    }
  }, [owner, threads]);

  const { conversations, requests } = useMemo(() => {
    // Threads with blocked accounts, either way round, are left out.
    const sorted = visibleChatThreads(
      threads ?? [],
      (peer) => accountsByAddress.get(normalizeChatAddress(peer)),
      isLookingUpAccounts
    ).sort((left, right) => right.updated - left.updated);

    return {
      conversations: sorted.filter((thread) => !thread.request),
      requests: sorted.filter((thread) => thread.request)
    };
  }, [accountsByAddress, isLookingUpAccounts, threads]);

  if (error instanceof ChatAuthError) {
    return <ChatAuthPrompt />;
  }

  if (error && !threads) {
    return (
      <ErrorMessage
        className="m-5"
        error={{ message: error.message }}
        onRetry={() => refetch()}
        title={t("messages.loadFailed")}
      />
    );
  }

  const isHoldingRows =
    isLookingUpAccounts &&
    Boolean(threads?.length) &&
    !requests.length &&
    !conversations.length;

  if (isPending || isHoldingRows) {
    return (
      <div aria-busy="true" className="pb-2">
        <span className="sr-only">{t("messages.loading")}</span>
        {/* The inbox tabs render before any row, so reserve their strip. */}
        <div aria-hidden className="px-4 pt-2 md:px-5">
          <div className="grid min-h-11 grid-cols-2 items-center">
            <Skeleton className="mx-auto h-4 w-24 rounded-full" />
            <Skeleton className="mx-auto h-4 w-20 rounded-full" />
          </div>
        </div>
        {Array.from({ length: 5 }, (_, index) => (
          <div
            className="flex min-h-[4.5rem] items-center gap-3 px-4 py-3 md:px-5"
            key={`chat-thread-skeleton-${index}`}
          >
            <Skeleton className="size-12 shrink-0 rounded-avatar" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-4">
                <Skeleton className="h-4 w-36 rounded-full" />
                <Skeleton className="h-3 w-10 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-3/4 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!requests.length && !conversations.length) {
    return (
      <div className="flex flex-col items-center px-6 py-16 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-brand-500/10 text-brand-500">
          <ChatBubbleLeftRightIcon aria-hidden className="size-icon-3xl" />
        </div>
        <h2 className="mt-5 font-semibold text-lg text-text-primary">
          {t("messages.emptyTitle")}
        </h2>
        <p className="mt-1.5 max-w-xs text-sm text-text-secondary">
          {t("messages.emptyBody")}
        </p>
        <Button
          className="mt-6"
          icon={<PlusIcon aria-hidden className="size-icon-sm" />}
          onClick={() => setShowNewChat(true)}
        >
          {t("messages.newChat")}
        </Button>
      </div>
    );
  }

  const isUnread = (thread: ChatThreadSummary) =>
    Boolean(baselined[owner]) && isChatUnread(seen, owner, thread);
  // Open on requests only when there is nothing else to read.
  const activeTab: InboxTab =
    chosenTab ?? (conversations.length ? "chats" : "requests");
  const unreadChats = conversations.filter(isUnread).length;

  const renderRows = (items: ChatThreadSummary[]) => (
    <ul>
      {items.map((thread) => {
        const peer = normalizeChatAddress(thread.peer);

        return (
          <ThreadRow
            account={accountsByAddress.get(peer)}
            key={peer}
            owner={owner}
            thread={thread}
            unread={isUnread(thread)}
          />
        );
      })}
    </ul>
  );

  const shown = activeTab === "requests" ? requests : conversations;

  return (
    <div className="pb-2">
      <div className="px-4 pt-2 md:px-5">
        <Tabs
          active={activeTab}
          activeVariant="brand-underline"
          ariaLabel={t("messages.title")}
          layout="stretch"
          layoutId="messages-inbox-tabs"
          setActive={(type) => setChosenTab(type as InboxTab)}
          tabs={[
            {
              name: t("messages.conversations"),
              suffix: <CountPill count={unreadChats} />,
              type: "chats"
            },
            {
              name: t("messages.requests"),
              suffix: <CountPill count={requests.length} />,
              type: "requests"
            }
          ]}
        />
      </div>
      {shown.length ? (
        <section
          aria-label={t(
            activeTab === "requests"
              ? "messages.requests"
              : "messages.conversations"
          )}
        >
          {activeTab === "requests" ? (
            <p className="px-4 pt-3 pb-1 text-text-tertiary text-xs md:px-5">
              {t("messages.requestsHint")}
            </p>
          ) : null}
          {renderRows(shown)}
        </section>
      ) : (
        <p className="px-6 py-12 text-center text-sm text-text-secondary">
          {t(
            activeTab === "requests"
              ? "messages.noRequests"
              : "messages.noConversations"
          )}
        </p>
      )}
    </div>
  );
};

export default ThreadList;
