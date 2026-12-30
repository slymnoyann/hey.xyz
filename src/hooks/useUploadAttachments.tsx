import { useCallback } from "react";
import { toast } from "sonner";
import {
  applyCompressedFilesToPreviews,
  compressFiles,
  createPreviewAttachments,
  validateFileSize
} from "@/helpers/attachmentUtils";
import { readImageDimensionsFromFile } from "@/helpers/readImageDimensionsFromFile";
import { isUploadTimedOutError } from "@/helpers/uploadTimeout";
import { useLocale } from "@/hooks/useLocale";
import { usePostAttachmentStore } from "@/store/non-persisted/post/usePostAttachmentStore";
import type { NewAttachment } from "@/types/misc";

const yieldToPaint = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });

const useUploadAttachments = () => {
  const { t } = useLocale();
  const {
    addAttachments,
    removeAttachments,
    setIsUploading,
    updateAttachments
  } = usePostAttachmentStore();

  const handleUploadAttachments = useCallback(
    async (attachments: FileList): Promise<NewAttachment[]> => {
      const files = Array.from(attachments);
      if (!files.length) {
        return [];
      }

      if (!files.every(validateFileSize)) {
        return [];
      }

      // The storage client brings the wallet library with it, so it comes once
      // there is something to upload, while the files are being prepared.
      const uploader = import("@/helpers/uploadToIPFS");
      // Reported where it is waited for, below.
      uploader.catch(() => {});

      const previewAttachments = createPreviewAttachments(files);
      const attachmentIds = previewAttachments.map(({ id }) => id as string);
      const previewsWithEarlyDimensions = await Promise.all(
        previewAttachments.map(async (preview) => {
          if (preview.type !== "Image" || !preview.file) {
            return preview;
          }

          const dimensions = await readImageDimensionsFromFile(preview.file);

          return {
            ...preview,
            ...dimensions
          };
        })
      );

      addAttachments(previewsWithEarlyDimensions);
      await yieldToPaint();

      let compressedFiles: File[];
      try {
        compressedFiles = await compressFiles(files);
      } catch {
        toast.error(t("shared.post.attachmentsPrepareFailed"));
        removeAttachments(attachmentIds);
        return [];
      }

      if (!compressedFiles.every(validateFileSize)) {
        removeAttachments(attachmentIds);
        return [];
      }

      const previewsForUpload = applyCompressedFilesToPreviews(
        previewsWithEarlyDimensions,
        compressedFiles
      );
      const previewsWithDimensions = await Promise.all(
        previewsForUpload.map(async (preview) => {
          if (preview.type !== "Image" || !preview.file) {
            return preview;
          }

          const dimensions = await readImageDimensionsFromFile(preview.file);

          return {
            ...preview,
            ...dimensions
          };
        })
      );
      updateAttachments(previewsWithDimensions);

      setIsUploading(true);
      try {
        const { default: uploadToIPFS } = await uploader;
        const uploaded = await uploadToIPFS(compressedFiles);
        if (uploaded.length !== previewsForUpload.length) {
          throw new Error("Some attachments failed to upload");
        }

        const result = uploaded.map((file, index) => ({
          ...previewsWithDimensions[index],
          mimeType: file.mimeType,
          uri: file.uri
        }));

        updateAttachments(result);
        return result;
      } catch (error) {
        toast.error(
          isUploadTimedOutError(error)
            ? t("shared.post.uploadTimedOut")
            : t("shared.post.uploadFailed")
        );
        removeAttachments(attachmentIds);
        return [];
      } finally {
        setIsUploading(false);
      }
    },
    [addAttachments, removeAttachments, setIsUploading, updateAttachments, t]
  );

  return { handleUploadAttachments };
};

export default useUploadAttachments;
