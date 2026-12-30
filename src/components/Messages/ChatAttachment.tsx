import {
  ArrowDownTrayIcon,
  DocumentIcon,
  PhotoIcon
} from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import cn from "@/helpers/cn";
import { NUMERIC_CLASS } from "@/helpers/designSystem";
import errorToast from "@/helpers/errorToast";
import { useLocale } from "@/hooks/useLocale";
import {
  chatImageMimeOf,
  formatChatFileSize,
  isSafeChatPreview
} from "./chatAttachments";
import { ChatAccountChangedError } from "./chatClient";
import { chatClient } from "./chatSession";
import type { PendingChatMessage } from "./useChat";

interface ChatAttachmentProps {
  /** A request keeps attachments closed until it is accepted. */
  isRequest: boolean;
  message: PendingChatMessage;
  onReceived?: () => void;
  peer: string;
}

const saveBlob = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
};

/**
 * A photo or file in a message. Photos show their thumbnail at once and the
 * full image on a tap; other files download. Nothing is fetched until the
 * reader asks for it.
 */
const ChatAttachment = ({
  isRequest,
  message,
  onReceived,
  peer
}: ChatAttachmentProps) => {
  const { locale, t } = useLocale();
  const file = message.file;
  const [fullUrl, setFullUrl] = useState<null | string>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(
    () => () => {
      if (fullUrl) {
        URL.revokeObjectURL(fullUrl);
      }
    },
    [fullUrl]
  );

  if (!file) {
    return null;
  }

  const imageMime = chatImageMimeOf(file.name);
  const isImage = Boolean(imageMime) || file.kind === "image";
  const preview =
    !isRequest && isSafeChatPreview(message.imagePreview)
      ? message.imagePreview
      : null;
  const shownImage = message.localUrl ?? fullUrl ?? preview;
  const canOpen = !isRequest && (file.ready || file.receivable);

  const open = async () => {
    if (!canOpen || isBusy || message.localUrl) {
      return;
    }

    setIsBusy(true);

    try {
      if (!file.ready) {
        // The peer offered it; fetch it into the inbox, then show it.
        await chatClient.receiveFile(peer, message.id);
        onReceived?.();
        return;
      }

      const blob = await chatClient.downloadFile(peer, message.id);

      if (isImage && imageMime) {
        setFullUrl(URL.createObjectURL(new Blob([blob], { type: imageMime })));
      } else {
        saveBlob(blob, file.name);
      }
    } catch (caught) {
      if (!(caught instanceof ChatAccountChangedError)) {
        errorToast(caught);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const status = isRequest
    ? t("messages.attachmentAfterAccept")
    : !file.ready && file.receivable
      ? t("messages.attachmentTapToReceive")
      : !file.ready && !message.own
        ? t("messages.attachmentPreparing")
        : null;

  if (isImage && shownImage) {
    const image = (
      <img
        alt=""
        className={cn(
          "block max-h-80 w-full max-w-64 rounded-panel object-cover",
          !fullUrl && !message.localUrl && "blur-[1px]",
          isBusy && "opacity-70"
        )}
        decoding="async"
        src={shownImage}
      />
    );

    return fullUrl || message.localUrl || !canOpen ? (
      fullUrl ? (
        <a
          aria-label={file.name}
          className="block"
          href={fullUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          {image}
        </a>
      ) : (
        <span aria-label={file.name} className="block" role="img">
          {image}
        </span>
      )
    ) : (
      <button
        aria-label={`${t("messages.attachmentOpen")}: ${file.name}`}
        className="relative block text-left"
        disabled={isBusy}
        onClick={() => void open()}
        type="button"
      >
        {image}
        {status ? (
          <span className="absolute inset-x-2 bottom-2 rounded-full bg-black/70 px-2 py-1 text-center text-white text-xs">
            {status}
          </span>
        ) : null}
      </button>
    );
  }

  const Icon = isImage ? PhotoIcon : DocumentIcon;

  return (
    <button
      aria-label={`${t("messages.attachmentOpen")}: ${file.name}`}
      className={cn(
        "flex w-64 max-w-full items-center gap-3 rounded-panel border p-2.5 text-left",
        message.own
          ? "border-white/30 text-white"
          : "border-border-default text-text-primary",
        canOpen && !message.localUrl ? "cursor-pointer" : "cursor-default"
      )}
      disabled={!canOpen || isBusy || Boolean(message.localUrl)}
      onClick={() => void open()}
      type="button"
    >
      <span
        className={cn(
          "inline-flex size-10 shrink-0 items-center justify-center rounded-icon",
          message.own ? "bg-white/20" : "bg-surface-hover"
        )}
      >
        <Icon aria-hidden className="size-icon-lg" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-sm">
          {file.name}
        </span>
        <span
          className={cn(
            "block text-xs",
            NUMERIC_CLASS,
            message.own ? "text-white/80" : "text-text-tertiary"
          )}
        >
          {status ?? formatChatFileSize(file.size, locale)}
        </span>
      </span>
      {canOpen && !message.localUrl ? (
        <ArrowDownTrayIcon
          aria-hidden
          className={cn("size-icon-md shrink-0", isBusy && "animate-pulse")}
        />
      ) : null}
    </button>
  );
};

export default ChatAttachment;
