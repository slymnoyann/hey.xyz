import {
  DocumentIcon,
  PaperClipIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import { PaperAirplaneIcon } from "@heroicons/react/24/solid";
import { useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { TextArea } from "@/components/Shared/UI";
import cn from "@/helpers/cn";
import { NUMERIC_CLASS } from "@/helpers/designSystem";
import { useLocale } from "@/hooks/useLocale";
import {
  type ChatAttachmentDraft,
  chatAttachmentProblemOf,
  createChatAttachmentDraft,
  formatChatFileSize,
  revokeChatAttachmentDraft
} from "./chatAttachments";

export const MAX_CHAT_TEXT_LENGTH = 4000;
/** Show the count only when it starts to matter. */
const COUNTER_FROM = MAX_CHAT_TEXT_LENGTH - 400;

/** Footer chrome shared by the composer, the request bar and the notice. */
export const CHAT_FOOTER_CLASS =
  "border-border-default border-t bg-surface-raised px-3 py-3 md:px-4";

interface ChatComposerProps {
  attachment?: ChatAttachmentDraft | null;
  autoFocus?: boolean;
  /** Omit to offer text only. */
  onAttachmentChange?: (attachment: ChatAttachmentDraft | null) => void;
  onChange: (value: string) => void;
  onSend: () => void;
  placeholder: string;
  value: string;
}

const ChatComposer = ({
  attachment = null,
  autoFocus,
  onAttachmentChange,
  onChange,
  onSend,
  placeholder,
  value
}: ChatComposerProps) => {
  const { locale, t } = useLocale();
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const length = value.trim().length;
  const tooLong = length > MAX_CHAT_TEXT_LENGTH;
  const canSend =
    (length > 0 || Boolean(attachment)) && !tooLong && !isPreparing;

  const chooseFile = async (file: File | undefined) => {
    if (!file || !onAttachmentChange) {
      return;
    }

    const problem = chatAttachmentProblemOf(file);

    if (problem) {
      toast.error(
        t(
          problem === "empty"
            ? "messages.attachmentEmpty"
            : "messages.attachmentTooLarge"
        )
      );
      return;
    }

    setIsPreparing(true);

    try {
      const next = await createChatAttachmentDraft(file);
      revokeChatAttachmentDraft(attachment);
      onAttachmentChange(next);
      textAreaRef.current?.focus({ preventScroll: true });
    } finally {
      setIsPreparing(false);
    }
  };

  const removeAttachment = () => {
    revokeChatAttachmentDraft(attachment);
    onAttachmentChange?.(null);
  };

  // Grow with the text up to the max height, then scroll inside.
  useLayoutEffect(() => {
    const element = textAreaRef.current;

    if (!element) {
      return;
    }

    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);

  useLayoutEffect(() => {
    if (autoFocus) {
      textAreaRef.current?.focus({ preventScroll: true });
    }
  }, [autoFocus]);

  return (
    <form
      className={CHAT_FOOTER_CLASS}
      onSubmit={(event) => {
        event.preventDefault();

        if (canSend) {
          onSend();
          textAreaRef.current?.focus({ preventScroll: true });
        }
      }}
    >
      {attachment ? (
        <div className="mb-2 flex items-center gap-3 rounded-panel border border-border-default p-2">
          {attachment.localUrl ? (
            <img
              alt=""
              className="size-12 shrink-0 rounded-icon object-cover"
              src={attachment.localUrl}
            />
          ) : (
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-icon bg-surface-hover text-text-secondary">
              <DocumentIcon aria-hidden className="size-icon-lg" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-sm text-text-primary">
              {attachment.fileName}
            </p>
            <p className={cn("text-text-tertiary text-xs", NUMERIC_CLASS)}>
              {formatChatFileSize(attachment.file.size, locale)}
            </p>
          </div>
          <button
            aria-label={t("messages.removeAttachment")}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover"
            onClick={removeAttachment}
            title={t("messages.removeAttachment")}
            type="button"
          >
            <XMarkIcon aria-hidden className="size-icon-md" />
          </button>
        </div>
      ) : null}
      <div className="flex items-end gap-2">
        {onAttachmentChange ? (
          <>
            <input
              aria-hidden
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                void chooseFile(file);
              }}
              ref={fileInputRef}
              tabIndex={-1}
              type="file"
            />
            <button
              aria-label={t("messages.attach")}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-secondary transition-[background-color,transform] duration-150 ease-standard hover:bg-surface-hover enabled:active:scale-95 disabled:opacity-50"
              disabled={isPreparing}
              onClick={() => fileInputRef.current?.click()}
              title={t("messages.attach")}
              type="button"
            >
              <PaperClipIcon aria-hidden className="size-icon-lg" />
            </button>
          </>
        ) : null}
        <TextArea
          aria-label={placeholder}
          className="max-h-40 min-h-11 resize-none overflow-y-auto rounded-panel py-2.5 leading-snug"
          errorMessage={tooLong ? t("messages.tooLong") : undefined}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          onPaste={(event) => {
            const file = Array.from(event.clipboardData.files)[0];

            if (file && onAttachmentChange) {
              event.preventDefault();
              void chooseFile(file);
            }
          }}
          placeholder={placeholder}
          ref={textAreaRef}
          rows={1}
          value={value}
        />
        <button
          aria-label={t("messages.send")}
          className={cn(
            "inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white transition-[opacity,transform] duration-150 ease-standard",
            "enabled:active:scale-95 disabled:opacity-50"
          )}
          disabled={!canSend}
          title={t("messages.send")}
          type="submit"
        >
          <PaperAirplaneIcon aria-hidden className="size-icon-lg" />
        </button>
      </div>
      {length >= COUNTER_FROM ? (
        <p
          className={cn(
            "mt-1 pr-14 text-right text-xs",
            NUMERIC_CLASS,
            tooLong ? "text-danger-text" : "text-text-tertiary"
          )}
        >
          {length}/{MAX_CHAT_TEXT_LENGTH}
        </p>
      ) : null}
    </form>
  );
};

export default ChatComposer;
