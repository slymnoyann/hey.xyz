import type { TranslationKey } from "@/i18n/createTranslator";
import type { ChatMessage } from "./chatClient";

export type ChatStatusTone = "danger" | "muted" | "pending";

interface ChatStatusMeta {
  labelKey: TranslationKey;
  tone: ChatStatusTone;
}

/** Upstream message statuses; anything unknown reads as plain "Sent". */
const STATUS_META: Record<string, ChatStatusMeta> = {
  delivered: { labelKey: "messages.delivered", tone: "muted" },
  failed: { labelKey: "messages.failed", tone: "danger" },
  /**
   * First contact. The inbox has saved it for delivery — the sender can close
   * the tab — and releases it once the recipient's inbox connects. That is
   * sent, not pending: "Queued" read as stuck. The thread's `connection`
   * says what delivery is waiting for.
   */
  queued: { labelKey: "messages.sent", tone: "muted" },
  sending: { labelKey: "messages.sending", tone: "pending" },
  sent: { labelKey: "messages.sent", tone: "muted" },
  warning: { labelKey: "messages.failed", tone: "danger" }
};

export const chatStatusMeta = (status: string): ChatStatusMeta =>
  STATUS_META[status] ?? STATUS_META.sent;

export interface ChatMessageRow<T extends ChatMessage = ChatMessage> {
  /** First bubble of a run from the same side. */
  isFirst: boolean;
  /** Last bubble of a run from the same side. */
  isLast: boolean;
  message: T;
  /** Status under the bubble: the newest own message, or one that needs attention. */
  showStatus: boolean;
}

/**
 * Lays a conversation out the way chat apps do: consecutive messages from the
 * same side form one run (tighter spacing, joined corners), and the status
 * line is shown once, under the newest own message, unless an older one is
 * still sending, queued or failed.
 */
export const layoutChatMessages = <T extends ChatMessage>(
  messages: readonly T[]
): ChatMessageRow<T>[] => {
  let lastOwnIndex = -1;

  for (const [index, message] of messages.entries()) {
    if (message.own) {
      lastOwnIndex = index;
    }
  }

  return messages.map((message, index) => {
    const previous = messages[index - 1];
    const next = messages[index + 1];
    const needsAttention = chatStatusMeta(message.status).tone !== "muted";

    return {
      isFirst: previous?.own !== message.own,
      isLast: next?.own !== message.own,
      message,
      showStatus: message.own && (index === lastOwnIndex || needsAttention)
    };
  });
};

/**
 * Whether a Lens block stands between the reader and this peer: one they
 * placed (`blockedByMe`) or one the peer placed on them (`blockedMe`).
 */
export type ChatBlock = "blockedByMe" | "blockedMe" | null;

interface BlockableAccount {
  operations?: null | {
    hasBlockedMe?: boolean | null;
    isBlockedByMe?: boolean | null;
  };
}

export const chatBlockOf = (account?: BlockableAccount | null): ChatBlock =>
  account?.operations?.isBlockedByMe
    ? "blockedByMe"
    : account?.operations?.hasBlockedMe
      ? "blockedMe"
      : null;

/**
 * Inbox rows to show. A peer still being looked up is held back, so a
 * blocked account's preview never flashes before its block is known.
 */
export const visibleChatThreads = <T extends { peer: string }>(
  threads: T[],
  accountOf: (peer: string) => BlockableAccount | undefined,
  isLookingUp: boolean
): T[] =>
  threads.filter((thread) => {
    const account = accountOf(thread.peer);

    return account ? chatBlockOf(account) === null : !isLookingUp;
  });

/** `0x1234…abcd` for peers with no Lens profile to name them. */
export const shortChatAddress = (address: string): string =>
  address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
