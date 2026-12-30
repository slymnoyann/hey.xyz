import { CheckIcon, ClockIcon } from "@heroicons/react/24/outline";
import {
  CheckCircleIcon,
  ExclamationCircleIcon
} from "@heroicons/react/24/solid";
import { memo, type ReactNode } from "react";
import { AvatarImage } from "@/components/Shared/UI";
import cn from "@/helpers/cn";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import ChatAttachment from "./ChatAttachment";
import { type ChatMessageRow, chatStatusMeta } from "./chatPresentation";
import type { PendingChatMessage } from "./useChat";

const URL_PATTERN = /(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]])/g;

/** Plain text with web links made clickable; React escapes the rest. */
const renderText = (text: string, own: boolean): ReactNode[] =>
  text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <a
        className={cn(
          "underline underline-offset-2",
          own ? "text-white" : "text-brand-text"
        )}
        href={part}
        key={index}
        rel="noopener noreferrer nofollow ugc"
        target="_blank"
      >
        {part}
      </a>
    ) : (
      part
    )
  );

const STATUS_ICONS = {
  delivered: CheckCircleIcon,
  failed: ExclamationCircleIcon,
  queued: CheckIcon,
  sending: ClockIcon,
  sent: CheckIcon,
  warning: ExclamationCircleIcon
} as const;

interface ChatMessageStatusProps {
  onDiscard?: () => void;
  onRetry?: () => void;
  status: string;
}

const ChatMessageStatus = ({
  onDiscard,
  onRetry,
  status
}: ChatMessageStatusProps) => {
  const { t } = useLocale();
  const meta = chatStatusMeta(status);

  // Our own send that never reached the inbox: offer to try again.
  if (onRetry) {
    return (
      <span className="mt-1 inline-flex items-center gap-1.5 text-danger-text text-xs">
        <ExclamationCircleIcon aria-hidden className="size-icon-xs" />
        <button
          className="font-semibold underline-offset-2 hover:underline"
          onClick={onRetry}
          type="button"
        >
          {t("messages.notSentRetry")}
        </button>
        {onDiscard ? (
          <>
            <span aria-hidden>·</span>
            <button
              className="text-text-tertiary underline-offset-2 hover:underline"
              onClick={onDiscard}
              type="button"
            >
              {t("messages.discard")}
            </button>
          </>
        ) : null}
      </span>
    );
  }
  const Icon =
    STATUS_ICONS[status as keyof typeof STATUS_ICONS] ?? STATUS_ICONS.sent;

  return (
    <span
      className={cn(
        "mt-1 inline-flex items-center gap-1 text-xs",
        meta.tone === "danger" ? "text-danger-text" : "text-text-tertiary"
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "size-icon-xs",
          status === "sending" && "motion-safe:animate-pulse"
        )}
      />
      {t(meta.labelKey)}
    </span>
  );
};

interface ChatMessageBubbleProps {
  isRequest?: boolean;
  onDiscard?: (id: string) => void;
  onReceived?: () => void;
  onRetry?: (id: string) => void;
  peer: string;
  peerAvatar: string;
  row: ChatMessageRow<PendingChatMessage>;
}

const ChatMessageBubble = ({
  isRequest = false,
  onDiscard,
  onReceived,
  onRetry,
  peer,
  peerAvatar,
  row
}: ChatMessageBubbleProps) => {
  const { isFirst, isLast, message, showStatus } = row;
  const { own } = message;
  const isUnsent = own && message.failed === true;
  const hasText = message.text.trim().length > 0;

  return (
    <div
      className={cn(
        "flex w-full items-end gap-2",
        own ? "justify-end" : "justify-start",
        isFirst ? "mt-3 first:mt-0" : "mt-0.5"
      )}
    >
      {own ? null : isLast ? (
        <AvatarImage
          alt=""
          className="mb-0.5 size-7 shrink-0 rounded-avatar"
          height={28}
          src={peerAvatar}
          width={28}
        />
      ) : (
        <span aria-hidden className="w-7 shrink-0" />
      )}
      <div
        className={cn(
          "flex min-w-0 max-w-[78%] flex-col",
          own ? "items-end" : "items-start"
        )}
      >
        {message.file ? (
          <div
            className={cn(
              hasText && "mb-0.5",
              message.status === "sending" && "opacity-70"
            )}
          >
            <ChatAttachment
              isRequest={isRequest}
              message={message}
              onReceived={onReceived}
              peer={peer}
            />
          </div>
        ) : null}
        {hasText ? (
          <div
            className={cn(
              "whitespace-pre-wrap rounded-panel px-3.5 py-2 text-base leading-snug [overflow-wrap:anywhere]",
              own
                ? cn(
                    "bg-brand-500 text-white",
                    !isFirst && "rounded-tr-icon",
                    !isLast && "rounded-br-icon",
                    message.status === "sending" && "opacity-70"
                  )
                : cn(
                    SURFACE_INSET_CLASS,
                    "text-text-primary",
                    !isFirst && "rounded-tl-icon",
                    !isLast && "rounded-bl-icon"
                  )
            )}
          >
            {renderText(message.text, own)}
          </div>
        ) : null}
        {showStatus || isUnsent ? (
          <ChatMessageStatus
            onDiscard={
              isUnsent && onDiscard ? () => onDiscard(message.id) : undefined
            }
            onRetry={
              isUnsent && onRetry ? () => onRetry(message.id) : undefined
            }
            status={message.status}
          />
        ) : null}
      </div>
    </div>
  );
};

export default memo(ChatMessageBubble);
