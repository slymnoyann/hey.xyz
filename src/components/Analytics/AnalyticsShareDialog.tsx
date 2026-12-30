import {
  ArrowDownTrayIcon,
  ClipboardDocumentIcon
} from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import Modal from "@/components/Shared/UI/Modal";
import {
  ACCOUNT_ANALYTICS_RANGES,
  type AccountAnalyticsRangeKey
} from "@/data/postAnalytics";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import {
  SEGMENTED_TRACK_CLASS,
  SURFACE_WELL_FRAMED_CLASS
} from "@/helpers/surfaceLayers";
import type { StockPnlCardData } from "@/helpers/tokenizedStockTrade/pnlShareCard";
import useComposerIsEmpty from "@/hooks/useComposerIsEmpty";
import { useLocale } from "@/hooks/useLocale";
import useUploadAttachments from "@/hooks/useUploadAttachments";
import type { AccountAnalyticsPageContent } from "@/i18n/locales/pages/accountAnalytics";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";

interface AnalyticsShareDialogProps {
  activeRange: AccountAnalyticsRangeKey;
  card: StockPnlCardData | null;
  content: AccountAnalyticsPageContent;
  filename: string;
  isLoading: boolean;
  onClose: () => void;
  onRangeChange: (rangeKey: string) => void;
  open: boolean;
  postText: string;
}

const ACTION_CLASS = cn(
  "inline-flex items-center justify-center gap-1.5 rounded-control px-3 py-2 font-medium text-sm transition-colors duration-150 ease-standard disabled:opacity-50",
  FOCUS_RING_CLASS
);

/**
 * Preview of the account analytics share card + range-specific post text.
 * Lets the reader switch across 7D / 2W / 4W / 3M / 1Y directly inside the
 * modal, copy the text or PNG, download it, or share both straight on Hey.
 */
const AnalyticsShareDialog = ({
  activeRange,
  card,
  content,
  filename,
  isLoading,
  onClose,
  onRangeChange,
  open,
  postText
}: AnalyticsShareDialogProps) => {
  const { t } = useLocale();
  const { openComposeModal } = useNewPostModalStore();
  const { setPostContent } = usePostStore();
  const isComposerEmpty = useComposerIsEmpty();
  const { handleUploadAttachments } = useUploadAttachments();
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open || isLoading || !card) {
      setBlob(null);
      setPreviewUrl(null);
      return;
    }

    let isCancelled = false;
    let url: string | null = null;

    void import("@/helpers/tokenizedStockTrade/pnlShareCard")
      .then(({ renderStockPnlShareCard }) => renderStockPnlShareCard(card))
      .then((next) => {
        if (isCancelled) {
          return;
        }

        url = URL.createObjectURL(next);
        setBlob(next);
        setPreviewUrl(url);
      })
      .catch(() => {
        if (!isCancelled) {
          toast.error(t("shared.post.attachmentsPrepareFailed"));
        }
      });

    return () => {
      isCancelled = true;

      if (url) {
        URL.revokeObjectURL(url);
      }

      setBlob(null);
      setPreviewUrl(null);
    };
  }, [card, isLoading, open, t]);

  const handleShareOnHey = async () => {
    if (!blob) {
      return;
    }

    if (isComposerEmpty) {
      setPostContent(postText);
    }

    onClose();
    openComposeModal();

    try {
      const transfer = new DataTransfer();
      transfer.items.add(new File([blob], filename, { type: "image/png" }));
      await handleUploadAttachments(transfer.files);
    } catch {
      toast.error(t("shared.post.attachmentsPrepareFailed"));
    }
  };

  const handleCopyImage = async () => {
    if (!blob) {
      return;
    }

    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob })
      ]);
      toast.success(content.share.imageCopied);
    } catch {
      toast.error(t("common.clipboardUnavailable"));
    }
  };

  const handleCopyText = async () => {
    if (!postText) {
      return;
    }

    try {
      await navigator.clipboard.writeText(postText);
      toast.success(content.share.textCopied);
    } catch {
      toast.error(t("common.clipboardUnavailable"));
    }
  };

  const handleDownload = () => {
    if (!previewUrl) {
      return;
    }

    const link = document.createElement("a");
    link.href = previewUrl;
    link.download = filename;
    link.click();
  };

  const rangeLabel = content.range.options[activeRange];

  return (
    <Modal
      onClose={onClose}
      show={open}
      size="md"
      title={`${content.share.dialogTitle} · ${rangeLabel}`}
    >
      <div className="space-y-3.5 p-4 sm:p-5">
        <div
          aria-label={content.range.label}
          className={cn("grid grid-cols-5 gap-1", SEGMENTED_TRACK_CLASS)}
          role="tablist"
        >
          {ACCOUNT_ANALYTICS_RANGES.map((range) => {
            const isSelected = range.key === activeRange;
            return (
              <button
                aria-selected={isSelected}
                className={cn(
                  "min-h-8 rounded-control px-2 py-1 text-center font-medium text-xs transition-colors duration-150 ease-standard",
                  FOCUS_RING_CLASS,
                  isSelected
                    ? "bg-surface-raised font-semibold text-brand-700 shadow-card ring-1 ring-border-default dark:bg-surface-inset dark:text-brand-400 dark:shadow-none dark:ring-white/[0.12]"
                    : "text-text-secondary hover:text-text-primary"
                )}
                key={range.key}
                onClick={() => onRangeChange(range.key)}
                role="tab"
                type="button"
              >
                {content.range.options[range.key]}
              </button>
            );
          })}
        </div>

        <div className="aspect-[5/3] w-full overflow-hidden rounded-control bg-surface-raised">
          {isLoading || (card && !previewUrl) ? (
            <div aria-busy="true" className="shimmer size-full" />
          ) : previewUrl ? (
            <img
              alt={`${content.share.dialogTitle} · ${rangeLabel}`}
              className="size-full object-contain"
              src={previewUrl}
            />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-1 px-6 text-center">
              <p className="font-semibold text-sm text-text-primary">
                {content.chart.emptyTitle}
              </p>
              <p className="max-w-xs text-text-secondary text-xs leading-relaxed">
                {content.chart.emptyBody}
              </p>
            </div>
          )}
        </div>

        <div className={cn(SURFACE_WELL_FRAMED_CLASS, "space-y-2 p-3")}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-text-secondary text-xs">
              {content.share.postTextLabel} · {rangeLabel}
            </span>
            <button
              className={cn(
                "inline-flex items-center gap-1 rounded-full bg-surface-raised px-2.5 py-1 font-medium text-text-secondary text-xs ring-1 ring-border-default transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary disabled:opacity-50",
                FOCUS_RING_CLASS
              )}
              disabled={isLoading || !postText}
              onClick={() => void handleCopyText()}
              type="button"
            >
              <ClipboardDocumentIcon aria-hidden className="size-icon-xs" />
              {content.share.copyText}
            </button>
          </div>
          <p className="whitespace-pre-line break-words text-sm text-text-primary leading-relaxed">
            {isLoading ? "…" : postText}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            className={cn(
              ACTION_CLASS,
              "bg-surface-raised text-text-secondary hover:bg-fill-control hover:text-text-primary"
            )}
            disabled={isLoading || !previewUrl}
            onClick={handleDownload}
            type="button"
          >
            <ArrowDownTrayIcon aria-hidden className="size-icon-sm" />
            {content.share.download}
          </button>
          <button
            className={cn(
              ACTION_CLASS,
              "bg-surface-raised text-text-secondary hover:bg-fill-control hover:text-text-primary"
            )}
            disabled={isLoading || !blob}
            onClick={() => void handleCopyImage()}
            type="button"
          >
            <ClipboardDocumentIcon aria-hidden className="size-icon-sm" />
            {content.share.copyImage}
          </button>
          <button
            className={cn(
              ACTION_CLASS,
              "bg-brand-600 text-white hover:bg-brand-700"
            )}
            disabled={isLoading || !blob}
            onClick={() => void handleShareOnHey()}
            type="button"
          >
            <img
              alt=""
              className="size-4 rounded-control"
              height={16}
              src="/logo-nav.png"
              width={16}
            />
            {content.share.shareOnHey}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default AnalyticsShareDialog;
