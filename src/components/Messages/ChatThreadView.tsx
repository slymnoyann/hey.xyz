import { ArrowDownIcon, NoSymbolIcon } from "@heroicons/react/24/outline";
import { InboxArrowDownIcon } from "@heroicons/react/24/solid";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { Link, useNavigate } from "react-router";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import { MOBILE_BOTTOM_NAV_OFFSET_CSS } from "@/components/Shared/layoutShell";
import Skeleton from "@/components/Shared/Skeleton";
import { AvatarImage, Button, ErrorMessage } from "@/components/Shared/UI";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { DEFAULT_AVATAR, TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import { useLocale } from "@/hooks/useLocale";
import { useAccountQuery } from "@/indexer/generated";
import { useBlockAlertStore } from "@/store/non-persisted/alert/useBlockAlertStore";
import ChatAuthPrompt from "./ChatAuthPrompt";
import ChatComposer, {
  CHAT_FOOTER_CLASS,
  MAX_CHAT_TEXT_LENGTH
} from "./ChatComposer";
import ChatMessageBubble from "./ChatMessageBubble";
import {
  type ChatAttachmentDraft,
  chatPreviewThatFits,
  revokeChatAttachmentDraft
} from "./chatAttachments";
import {
  ChatAccountChangedError,
  ChatAuthError,
  type ChatFileUpload
} from "./chatClient";
import { markChatSeen } from "./chatInboxState";
import {
  chatBlockOf,
  layoutChatMessages,
  shortChatAddress
} from "./chatPresentation";
import { chatClient } from "./chatSession";
import { type PendingChatMessage, useChatThread } from "./useChat";

const MAX_NAME_LENGTH = 260;
/** Closer than this to the bottom counts as "reading the latest". */
const NEAR_BOTTOM_PX = 160;

const NO_MESSAGES: never[] = [];

const fillName = (template: string, name: string) =>
  template.replace("{name}", name);

/** What it takes to send (or resend) one message; the id never changes. */
interface Outgoing {
  attachment?: ChatAttachmentDraft;
  id: string;
  text: string;
}

const pendingRowOf = (
  outgoing: Outgoing,
  status: "failed" | "sending"
): PendingChatMessage => ({
  failed: status === "failed",
  id: outgoing.id,
  own: true,
  status,
  text: outgoing.text,
  ...(outgoing.attachment
    ? {
        file: {
          name: outgoing.attachment.fileName,
          ready: false,
          receivable: false,
          size: outgoing.attachment.file.size,
          ...(outgoing.attachment.isImage ? { kind: "image" as const } : {})
        },
        localUrl: outgoing.attachment.localUrl
      }
    : {})
});

interface ChatThreadViewProps {
  owner: string;
  peer: string;
}

const ChatThreadView = ({ owner, peer }: ChatThreadViewProps) => {
  const { t } = useLocale();
  const navigate = useNavigate();
  const { setShowBlockOrUnblockAlert } = useBlockAlertStore();
  const scrollRef = useOptionalMainColumnScrollRef();
  const {
    canLoadOlder,
    error,
    isLoading: isThreadLoading,
    isLoadingOlder,
    loadOlder,
    messages,
    refresh,
    setPending,
    thread
  } = useChatThread(owner, peer);
  const { data: accountData, loading: isAccountLoading } = useAccountQuery({
    fetchPolicy: "cache-first",
    variables: { request: { address: peer } }
  });
  const account = accountData?.account ?? null;
  const block = chatBlockOf(account);
  // Wait for the peer's account too: whether a block applies decides what
  // this screen may show.
  const isLoading = isThreadLoading || (isAccountLoading && !accountData);
  const accountInfo = account ? getAccount(account) : null;
  // Accounts without a Lens handle get a `#0x…` stand-in; show none.
  const handle = account?.username ? accountInfo?.username : null;
  const displayName = accountInfo?.name || shortChatAddress(peer);
  const peerName = (accountInfo?.name || thread?.name || peer).slice(
    0,
    MAX_NAME_LENGTH
  );
  const peerAvatar = account
    ? getAvatar(account, TRANSFORMS.AVATAR_TINY)
    : DEFAULT_AVATAR;

  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<ChatAttachmentDraft | null>(
    null
  );
  const [authFailed, setAuthFailed] = useState(false);
  const [requestAction, setRequestAction] = useState<
    "accept" | "ignore" | null
  >(null);
  const [hasNewBelow, setHasNewBelow] = useState(false);
  /**
   * Messages on their way out, by id. A failed one stays in the thread and is
   * retried with the same id, so the inbox never delivers it twice.
   */
  const outgoingRef = useRef(new Map<string, Outgoing>());
  const endRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const [footerHeight, setFooterHeight] = useState(0);
  const didInitialScrollRef = useRef(false);
  const restoreFromBottomRef = useRef<null | number>(null);
  // Nothing from an account the reader blocked is shown.
  const visibleMessages = block === "blockedByMe" ? NO_MESSAGES : messages;
  const rows = useMemo(
    () => layoutChatMessages(visibleMessages),
    [visibleMessages]
  );
  const lastMessage = visibleMessages.at(-1);
  // Only while a first message is actually waiting in the outbox.
  const deliveryHint =
    thread?.connection &&
    !block &&
    lastMessage?.own &&
    lastMessage.status === "queued"
      ? fillName(
          t(
            thread.connection === "waiting"
              ? "messages.deliveryWaiting"
              : "messages.deliveryConnecting"
          ),
          displayName
        )
      : null;

  const isNearBottom = useCallback(() => {
    const element = scrollRef?.current;

    return (
      !element ||
      element.scrollHeight - element.scrollTop - element.clientHeight <
        NEAR_BOTTOM_PX
    );
  }, [scrollRef]);

  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = "auto") => {
      const element = scrollRef?.current;

      if (element) {
        element.scrollTo({ behavior, top: element.scrollHeight });
      } else {
        endRef.current?.scrollIntoView({ behavior, block: "end" });
      }

      setHasNewBelow(false);
    },
    [scrollRef]
  );

  // Open at the latest message; afterwards follow new ones only when the
  // reader is already at the bottom or sent it, else offer a jump down.
  useLayoutEffect(() => {
    if (!lastMessage) {
      return;
    }

    if (!didInitialScrollRef.current) {
      didInitialScrollRef.current = true;
      scrollToBottom();
      return;
    }

    if (lastMessage.own || isNearBottom()) {
      scrollToBottom("smooth");
    } else {
      setHasNewBelow(true);
    }
  }, [isNearBottom, lastMessage?.id, scrollToBottom]);

  // Keep the reader's place when earlier messages are added above.
  useLayoutEffect(() => {
    const element = scrollRef?.current;
    const fromBottom = restoreFromBottomRef.current;

    if (element && fromBottom !== null && !isLoadingOlder) {
      element.scrollTop = element.scrollHeight - fromBottom;
      restoreFromBottomRef.current = null;
    }
  }, [isLoadingOlder, messages.length, scrollRef]);

  useEffect(() => {
    const element = scrollRef?.current;

    if (!element || !hasNewBelow) {
      return;
    }

    const handleScroll = () => {
      if (isNearBottom()) {
        setHasNewBelow(false);
      }
    };

    element.addEventListener("scroll", handleScroll, { passive: true });
    return () => element.removeEventListener("scroll", handleScroll);
  }, [hasNewBelow, isNearBottom, scrollRef]);

  useEffect(() => {
    const element = footerRef.current;

    if (!element) {
      return;
    }

    const observer = new ResizeObserver(() =>
      setFooterHeight(element.offsetHeight)
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Reading the conversation marks it read in the inbox.
  useEffect(() => {
    if (thread?.updated) {
      markChatSeen(owner, peer, thread.updated);
    }
  }, [owner, peer, thread?.updated]);

  const handleError = useCallback((caught: unknown) => {
    if (caught instanceof ChatAccountChangedError) {
      return;
    }

    if (caught instanceof ChatAuthError) {
      setAuthFailed(true);
      return;
    }

    errorToast(caught);
  }, []);

  const transmit = useCallback(
    async (outgoing: Outgoing) => {
      const row = pendingRowOf(outgoing, "sending");
      setPending((current) =>
        current.some((message) => message.id === outgoing.id)
          ? current.map((message) =>
              message.id === outgoing.id ? row : message
            )
          : [...current, row]
      );

      try {
        if (outgoing.attachment) {
          const upload: ChatFileUpload = {
            file: outgoing.attachment.file,
            fileName: outgoing.attachment.fileName,
            imagePreview: chatPreviewThatFits(
              outgoing.attachment.imagePreview,
              outgoing.text,
              outgoing.attachment.fileName
            )
          };
          await chatClient.sendFile(
            peer,
            peerName,
            outgoing.text,
            outgoing.id,
            upload
          );
        } else {
          await chatClient.send(peer, peerName, outgoing.text, outgoing.id);
        }

        outgoingRef.current.delete(outgoing.id);
        await refresh();
        setPending((current) =>
          current.filter((message) => message.id !== outgoing.id)
        );
        revokeChatAttachmentDraft(outgoing.attachment);
      } catch (caught) {
        if (caught instanceof ChatAccountChangedError) {
          return;
        }

        // Keep it in the thread, marked failed: a tap sends it again.
        setPending((current) =>
          current.map((message) =>
            message.id === outgoing.id
              ? pendingRowOf(outgoing, "failed")
              : message
          )
        );
        handleError(caught);
      }
    },
    [handleError, peer, peerName, refresh, setPending]
  );

  const handleSend = useCallback(() => {
    const text = draft.trim();

    if ((!text && !attachment) || text.length > MAX_CHAT_TEXT_LENGTH) {
      return;
    }

    const outgoing: Outgoing = {
      id: crypto.randomUUID(),
      text,
      ...(attachment ? { attachment } : {})
    };
    outgoingRef.current.set(outgoing.id, outgoing);
    setDraft("");
    setAttachment(null);
    void transmit(outgoing);
  }, [attachment, draft, transmit]);

  const handleRetry = useCallback(
    (id: string) => {
      const outgoing = outgoingRef.current.get(id);

      if (outgoing) {
        void transmit(outgoing);
      }
    },
    [transmit]
  );

  const handleDiscard = useCallback(
    (id: string) => {
      revokeChatAttachmentDraft(outgoingRef.current.get(id)?.attachment);
      outgoingRef.current.delete(id);
      setPending((current) => current.filter((message) => message.id !== id));
    },
    [setPending]
  );

  // Local previews are object URLs: release them with the conversation.
  const attachmentRef = useRef(attachment);
  attachmentRef.current = attachment;

  useEffect(() => {
    const outgoing = outgoingRef.current;

    return () => {
      revokeChatAttachmentDraft(attachmentRef.current);

      for (const item of outgoing.values()) {
        revokeChatAttachmentDraft(item.attachment);
      }
    };
  }, []);

  const handleAccept = useCallback(async () => {
    setRequestAction("accept");

    try {
      await chatClient.accept(peer);
      await refresh();
    } catch (caught) {
      handleError(caught);
    } finally {
      setRequestAction(null);
    }
  }, [handleError, peer, refresh]);

  const handleIgnore = useCallback(async () => {
    setRequestAction("ignore");

    try {
      await chatClient.ignore(peer);
      await refresh();
      void navigate("/messages", { replace: true });
    } catch (caught) {
      handleError(caught);
      setRequestAction(null);
    }
  }, [handleError, navigate, peer, refresh]);

  const handleBlock = useCallback(() => {
    if (account) {
      setShowBlockOrUnblockAlert(true, account);
    }
  }, [account, setShowBlockOrUnblockAlert]);

  // Blocking someone whose request is open declines it too, for good.
  const declinedAfterBlockRef = useRef(false);

  useEffect(() => {
    if (
      !thread?.request ||
      block !== "blockedByMe" ||
      declinedAfterBlockRef.current
    ) {
      return;
    }

    declinedAfterBlockRef.current = true;
    chatClient
      .ignore(peer)
      .then(() => refresh())
      .catch(() => {
        declinedAfterBlockRef.current = false;
      });
  }, [block, peer, refresh, thread?.request]);

  const handleLoadOlder = useCallback(() => {
    const element = scrollRef?.current;

    if (element) {
      restoreFromBottomRef.current = element.scrollHeight - element.scrollTop;
    }

    loadOlder().catch((caught) => {
      restoreFromBottomRef.current = null;
      handleError(caught);
    });
  }, [handleError, loadOlder, scrollRef]);

  if (authFailed || error instanceof ChatAuthError) {
    return <ChatAuthPrompt />;
  }

  const failedToLoad = Boolean(error) && !thread && !isLoading;
  const isNewConversation = !isLoading && !failedToLoad && thread === null;
  // A new conversation (`null`) can start with a first message; an existing
  // one needs an accepted, sendable thread.
  const showComposer =
    !block &&
    !isLoading &&
    !failedToLoad &&
    (!thread || (!thread.request && thread.canSend));
  const cannotSend =
    !block &&
    !isLoading &&
    !failedToLoad &&
    Boolean(thread) &&
    !thread?.request &&
    !thread?.canSend;

  return (
    <div className="relative flex min-h-[calc(100dvh-7.5rem)] flex-col max-md:min-h-[calc(100dvh-6rem)]">
      <div
        aria-live="polite"
        className="flex flex-1 flex-col px-3 py-4 md:px-4"
      >
        {canLoadOlder && !isLoading && block !== "blockedByMe" ? (
          <Button
            className="mb-4 self-center"
            disabled={isLoadingOlder}
            loading={isLoadingOlder}
            onClick={handleLoadOlder}
            outline
            size="sm"
          >
            {t("messages.loadEarlier")}
          </Button>
        ) : null}

        {(!canLoadOlder || block === "blockedByMe") &&
        !isLoading &&
        !failedToLoad ? (
          <div className="flex flex-col items-center px-4 pt-4 pb-8 text-center">
            <AvatarImage
              alt=""
              className="size-20 rounded-avatar"
              height={80}
              src={
                account
                  ? getAvatar(account, TRANSFORMS.AVATAR_SMALL)
                  : DEFAULT_AVATAR
              }
              width={80}
            />
            <AccountNameWithPremiumBadge
              address={peer}
              align="center"
              badgeSize="lg"
              className="mt-3 text-lg text-text-primary"
              name={displayName}
            />
            {handle ? (
              <span className="text-sm text-text-tertiary">@{handle}</span>
            ) : null}
            {account?.metadata?.bio ? (
              <p className="mt-2 line-clamp-2 max-w-sm text-sm text-text-secondary">
                {markdownToPlainText(account.metadata.bio)}
              </p>
            ) : null}
            <Link
              className="mt-4 inline-flex min-h-9 items-center rounded-full border border-border-default px-4 font-semibold text-sm text-text-primary transition-colors duration-150 ease-standard hover:bg-surface-hover"
              to={accountInfo?.link || `/account/${peer}`}
            >
              {t("messages.viewProfile")}
            </Link>
            {isNewConversation && !block ? (
              <p className="mt-5 max-w-sm text-text-tertiary text-xs">
                {fillName(t("messages.firstMessageHint"), displayName)}
              </p>
            ) : null}
          </div>
        ) : null}

        {failedToLoad && error ? (
          <ErrorMessage
            className="my-4"
            error={{ message: error.message }}
            onRetry={() => refresh()}
            title={t("messages.loadFailed")}
          />
        ) : null}

        {isLoading ? (
          <div aria-busy="true" className="mt-auto flex flex-col gap-2">
            <span className="sr-only">{t("messages.loading")}</span>
            <div className="flex items-end gap-2">
              <div aria-hidden className="w-7 shrink-0" />
              <Skeleton className="h-10 w-44 rounded-panel" />
            </div>
            <div className="flex items-end gap-2">
              <Skeleton className="size-7 shrink-0 rounded-avatar" />
              <Skeleton className="h-10 w-60 rounded-panel" />
            </div>
            <Skeleton className="ml-auto h-10 w-52 rounded-panel" />
            <Skeleton className="ml-auto h-10 w-32 rounded-panel" />
            <div className="flex items-end gap-2">
              <Skeleton className="size-7 shrink-0 rounded-avatar" />
              <Skeleton className="h-10 w-48 rounded-panel" />
            </div>
          </div>
        ) : null}

        <div className="mt-auto flex flex-col">
          {rows.map((row) => (
            <ChatMessageBubble
              isRequest={Boolean(thread?.request)}
              key={row.message.id}
              onDiscard={handleDiscard}
              onReceived={refresh}
              onRetry={handleRetry}
              peer={peer}
              peerAvatar={peerAvatar}
              row={row}
            />
          ))}
          {deliveryHint ? (
            <p className="mt-1 self-end text-right text-text-tertiary text-xs">
              {deliveryHint}
            </p>
          ) : null}
        </div>
        <div ref={endRef} />
      </div>

      {/* Desktop: sticks to the column's bottom. Mobile: pinned above the tab
          bar, since the column's bottom padding already clears that bar. */}
      <div
        className="sticky bottom-0 z-sticky max-md:fixed max-md:inset-x-0 max-md:bottom-[var(--chat-bottom-offset)]"
        ref={footerRef}
        style={
          {
            "--chat-bottom-offset": MOBILE_BOTTOM_NAV_OFFSET_CSS
          } as CSSProperties
        }
      >
        {hasNewBelow ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-full mb-3 flex justify-center">
            <button
              className="pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-500 px-4 font-semibold text-sm text-white shadow-elevated transition-transform duration-150 ease-standard active:scale-95"
              onClick={() => scrollToBottom("smooth")}
              type="button"
            >
              <ArrowDownIcon aria-hidden className="size-icon-sm" />
              {t("messages.newMessagesBelow")}
            </button>
          </div>
        ) : null}

        {thread?.request && !block ? (
          <div className={CHAT_FOOTER_CLASS}>
            <div className="flex items-start gap-3 px-1">
              <InboxArrowDownIcon
                aria-hidden
                className="mt-0.5 size-icon-lg shrink-0 text-brand-500"
              />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm text-text-primary">
                  {t("messages.requestTitle")}
                </p>
                <p className="mt-0.5 text-sm text-text-secondary">
                  {fillName(t("messages.requestBody"), displayName)}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-2">
              <Button
                className="w-full"
                disabled={requestAction !== null}
                loading={requestAction === "accept"}
                onClick={handleAccept}
              >
                {t("messages.accept")}
              </Button>
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  disabled={requestAction !== null}
                  loading={requestAction === "ignore"}
                  onClick={handleIgnore}
                  outline
                  variant="secondary"
                >
                  {t("messages.ignore")}
                </Button>
                {account ? (
                  <Button
                    className="flex-1 text-danger-text dark:text-danger-text"
                    disabled={requestAction !== null}
                    icon={<NoSymbolIcon aria-hidden className="size-icon-sm" />}
                    onClick={handleBlock}
                    outline
                    variant="secondary"
                  >
                    {t("messages.block")}
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {block && !isLoading ? (
          <div
            className={cn(
              CHAT_FOOTER_CLASS,
              "flex items-center justify-center gap-2 text-center text-sm text-text-secondary"
            )}
          >
            <NoSymbolIcon aria-hidden className="size-icon-sm shrink-0" />
            {fillName(
              t(
                block === "blockedByMe"
                  ? "messages.blockedByMe"
                  : "messages.blockedMe"
              ),
              displayName
            )}
          </div>
        ) : null}

        {cannotSend ? (
          <div
            className={cn(
              CHAT_FOOTER_CLASS,
              "flex items-center justify-center gap-2 text-sm text-text-secondary"
            )}
          >
            <NoSymbolIcon aria-hidden className="size-icon-sm" />
            {t("messages.cannotSend")}
          </div>
        ) : null}

        {showComposer ? (
          <ChatComposer
            attachment={attachment}
            autoFocus={isNewConversation}
            onAttachmentChange={setAttachment}
            onChange={setDraft}
            onSend={handleSend}
            placeholder={fillName(t("messages.placeholderTo"), displayName)}
            value={draft}
          />
        ) : null}
      </div>
      {/* Keeps the newest message clear of the pinned footer and tab bar. */}
      <div
        aria-hidden
        className="md:hidden"
        style={{
          height: `calc(${footerHeight}px + ${MOBILE_BOTTOM_NAV_OFFSET_CSS})`
        }}
      />
    </div>
  );
};

export default ChatThreadView;
