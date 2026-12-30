import {
  ArrowDownTrayIcon,
  ArrowUpOnSquareIcon,
  ClipboardDocumentIcon
} from "@heroicons/react/24/outline";
import { type ReactNode, useEffect, useState } from "react";
import { toast } from "sonner";
import ShareAction from "@/components/Shared/ShareImage/ShareAction";
import XShareIcon from "@/components/Shared/ShareImage/XShareIcon";
import cn from "@/helpers/cn";
import { encodeURIComponentSafe } from "@/helpers/sanitizeUnpairedSurrogates";
import { SHEET_WELL_CLASS } from "@/helpers/surfaceLayers";
import useComposerIsEmpty from "@/hooks/useComposerIsEmpty";
import { useLocale } from "@/hooks/useLocale";
import useUploadAttachments from "@/hooks/useUploadAttachments";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

export interface ShareImageProps {
  /** The picture's own shape, so nothing moves when it arrives. */
  aspectClassName: string;
  /** Sits above the actions: a choice that changes the picture. */
  children?: ReactNode;
  fileName: string;
  onClose: () => void;
  /** What a post starts with; the picture goes along with it. */
  postText: string;
  /** Draws the picture. A new function draws a new one. */
  render: () => Promise<Blob>;
}

/**
 * A picture and every way to pass it on: the phone's own share sheet, a post on
 * Hey, one on X, the clipboard, a file. It is drawn once per opening, so what is
 * previewed is what is shared. Stands in a dialog of its own or in one that is
 * open already, and lives as long as that is on screen, its way out included.
 */
const ShareImage = ({
  aspectClassName,
  children,
  fileName,
  onClose,
  postText,
  render
}: ShareImageProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const { openComposeModal } = useNewPostModalStore();
  const { setPostContent } = usePostStore();
  const isComposerEmpty = useComposerIsEmpty();
  const { handleUploadAttachments } = useUploadAttachments();
  const [picture, setPicture] = useState<{
    file: File;
    source: () => Promise<Blob>;
    url: string;
  } | null>(null);
  // After a choice changes, the last picture stays in view until the new one is
  // drawn, but it can no longer be shared: it may show what was just hidden.
  const image = picture?.source === render ? picture : null;

  useEffect(() => {
    let isCancelled = false;

    void render()
      .then((blob) => {
        if (!isCancelled) {
          setPicture({
            file: new File([blob], fileName, { type: "image/png" }),
            source: render,
            url: URL.createObjectURL(blob)
          });
        }
      })
      .catch(() => {
        if (!isCancelled) {
          toast.error(t("shared.post.attachmentsPrepareFailed"));
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [fileName, render, t]);

  useEffect(() => {
    const url = picture?.url;

    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [picture]);

  const canShareFile = Boolean(
    image && navigator.canShare?.({ files: [image.file] })
  );

  const handleShareNative = async () => {
    if (!image) {
      return;
    }

    try {
      await navigator.share({ files: [image.file], text: postText });
      onClose();
    } catch {
      // Closed without sharing, which is an answer too.
    }
  };

  const handleShareOnHey = async () => {
    if (!image) {
      return;
    }

    onClose();

    if (!currentAccount) {
      setShowAuthModal(true, "login");
      return;
    }

    // A draft in progress is never overwritten for a share.
    if (isComposerEmpty) {
      setPostContent(postText);
    }

    openComposeModal();

    try {
      const transfer = new DataTransfer();
      transfer.items.add(image.file);
      await handleUploadAttachments(transfer.files);
    } catch {
      toast.error(t("shared.post.attachmentsPrepareFailed"));
    }
  };

  const handleCopy = async () => {
    if (!image) {
      return;
    }

    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": image.file })
      ]);
      toast.success(t("stock.portfolioImageCopied"));
    } catch {
      toast.error(t("common.clipboardUnavailable"));
    }
  };

  const handleDownload = () => {
    if (!image) {
      return;
    }

    const link = document.createElement("a");
    link.href = image.url;
    link.download = fileName;
    link.click();
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div
        className={cn(
          SHEET_WELL_CLASS,
          "overflow-hidden ring-1 ring-border-subtle"
        )}
      >
        {picture ? (
          <img
            // The post says in words what the picture shows.
            alt={postText.split("\n", 1)[0]}
            className={cn("motion-overlay block w-full", aspectClassName)}
            src={picture.url}
          />
        ) : (
          <div
            aria-busy="true"
            className={cn("shimmer w-full", aspectClassName)}
          />
        )}
      </div>
      {children}
      <div className="flex items-start gap-1">
        {canShareFile ? (
          <ShareAction
            isDisabled={!image}
            isPrimary
            label={t("stock.whatIf.share")}
            onClick={() => void handleShareNative()}
          >
            <ArrowUpOnSquareIcon aria-hidden className="size-icon-lg" />
          </ShareAction>
        ) : null}
        <ShareAction
          isDisabled={!image}
          isPrimary={!canShareFile}
          label={t("stock.shareOnHey")}
          onClick={() => void handleShareOnHey()}
        >
          <img
            alt=""
            className="size-5"
            height={20}
            src="/logo-nav.png"
            width={20}
          />
        </ShareAction>
        <ShareAction
          isDisabled={!image}
          label={t("stock.shareOnX")}
          onClick={() =>
            window.open(
              `https://x.com/intent/tweet?text=${encodeURIComponentSafe(postText)}`,
              "_blank",
              "noopener,noreferrer"
            )
          }
        >
          <XShareIcon />
        </ShareAction>
        <ShareAction
          isDisabled={!image}
          label={t("stock.portfolioCopyImage")}
          onClick={() => void handleCopy()}
        >
          <ClipboardDocumentIcon aria-hidden className="size-icon-lg" />
        </ShareAction>
        <ShareAction
          isDisabled={!image}
          label={t("stock.browse.pnlDownload")}
          onClick={handleDownload}
        >
          <ArrowDownTrayIcon aria-hidden className="size-icon-lg" />
        </ShareAction>
      </div>
    </div>
  );
};

export default ShareImage;
