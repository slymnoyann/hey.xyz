import {
  article,
  audio,
  embed,
  image,
  type ContentWarning as LensContentWarning,
  mint,
  textOnly,
  transaction as transactionMetadata,
  video
} from "@lens-protocol/metadata";
import { useCallback } from "react";
import { extractTopicTagsFromContent } from "@/helpers/extractHashtagsFromContent";
import { usePostAttachmentStore } from "@/store/non-persisted/post/usePostAttachmentStore";
import { usePostContentWarningStore } from "@/store/non-persisted/post/usePostContentWarningStore";
import { usePostLicenseStore } from "@/store/non-persisted/post/usePostLicenseStore";
import { usePostSpecialMetadataStore } from "@/store/non-persisted/post/usePostSpecialMetadataStore";
import { usePostVideoStore } from "@/store/non-persisted/post/usePostVideoStore";
import { usePostAudioStore } from "../store/non-persisted/post/usePostAudioStore";

interface UsePostMetadataProps {
  baseMetadata: any;
}

const usePostMetadata = () => {
  const { videoDurationInSeconds, videoThumbnail } = usePostVideoStore();
  const { audioPost } = usePostAudioStore();
  const { license } = usePostLicenseStore();
  const { contentWarning } = usePostContentWarningStore();
  const { attachments } = usePostAttachmentStore();
  const { articleTitle, embedUrl, kind, mintLink, transaction } =
    usePostSpecialMetadataStore();

  const assertUploadedAttachment = (
    attachment: (typeof attachments)[number] | undefined
  ) => {
    if (!attachment?.uri || !attachment.mimeType) {
      throw new Error("Please wait for attachments to finish uploading.");
    }

    return { ...attachment, uri: attachment.uri };
  };

  const formatAttachments = () =>
    attachments.slice(1).map((attachment) => ({
      item: assertUploadedAttachment(attachment).uri,
      type: attachment.mimeType
    }));

  const formatAllAttachments = () =>
    attachments.map((attachment) => ({
      item: assertUploadedAttachment(attachment).uri,
      type: attachment.mimeType
    }));

  const getVideoDuration = () => {
    const duration = Number.parseFloat(videoDurationInSeconds);
    if (!videoThumbnail.url || !Number.isFinite(duration) || duration <= 0) {
      throw new Error("Add a valid video thumbnail before posting.");
    }

    return Math.round(duration);
  };

  const getMetadata = useCallback(
    ({ baseMetadata }: UsePostMetadataProps) => {
      const content = baseMetadata.content as string | undefined;
      const tags = extractTopicTagsFromContent(content);
      const withTags = tags.length > 0 ? { tags } : {};
      const withWarning = contentWarning
        ? { contentWarning: contentWarning as unknown as LensContentWarning }
        : {};
      const secondaryAttachments = formatAllAttachments();
      const withAttachments =
        secondaryAttachments.length > 0
          ? { attachments: secondaryAttachments }
          : {};

      if (kind === "embed" && embedUrl) {
        return embed({
          content: content || "",
          embed: embedUrl,
          ...withTags,
          ...withWarning,
          ...withAttachments
        } as any);
      }

      if (kind === "mint" && mintLink) {
        return mint({
          content: content || "",
          mintLink,
          ...withTags,
          ...withWarning,
          ...withAttachments
        } as any);
      }

      if (kind === "transaction" && transaction) {
        return transactionMetadata({
          chainId: transaction.chainId,
          content: content || "",
          txHash: transaction.txHash,
          type: transaction.type,
          ...withTags,
          ...withWarning,
          ...withAttachments
        } as any);
      }

      const primaryAttachment = attachments[0];
      const hasAttachments = Boolean(primaryAttachment);
      const isImage = primaryAttachment?.type === "Image";
      const isAudio = primaryAttachment?.type === "Audio";
      const isVideo = primaryAttachment?.type === "Video";
      const forceArticle = kind === "article";

      if (!hasAttachments) {
        if (forceArticle || (content?.length ?? 0) > 2000) {
          return article({
            content: content || "",
            ...(articleTitle ? { title: articleTitle } : {}),
            ...withTags,
            ...withWarning
          });
        }

        return textOnly({
          content: content || "",
          ...withTags,
          ...withWarning
        });
      }

      if (forceArticle) {
        return article({
          content: content || "",
          ...(articleTitle ? { title: articleTitle } : {}),
          ...withTags,
          ...withWarning,
          ...withAttachments
        } as any);
      }

      const attachmentsToBeUploaded = formatAttachments();
      const uploadedPrimaryAttachment =
        assertUploadedAttachment(primaryAttachment);

      if (isImage) {
        return image({
          ...baseMetadata,
          ...withTags,
          ...withWarning,
          ...(attachmentsToBeUploaded.length > 0 && {
            attachments: attachmentsToBeUploaded
          }),
          image: {
            ...(license && { license }),
            item: uploadedPrimaryAttachment.uri,
            type: uploadedPrimaryAttachment.mimeType
          }
        });
      }

      if (isAudio) {
        return audio({
          ...baseMetadata,
          ...withTags,
          ...withWarning,
          ...(attachmentsToBeUploaded.length > 0 && {
            attachments: attachmentsToBeUploaded
          }),
          audio: {
            ...(audioPost.artist && {
              artist: audioPost.artist
            }),
            cover: audioPost.cover,
            item: uploadedPrimaryAttachment.uri,
            type: uploadedPrimaryAttachment.mimeType,
            ...(license && { license })
          }
        });
      }

      if (isVideo) {
        return video({
          ...baseMetadata,
          ...withTags,
          ...withWarning,
          ...(attachmentsToBeUploaded.length > 0 && {
            attachments: attachmentsToBeUploaded
          }),
          video: {
            cover: videoThumbnail.url,
            duration: getVideoDuration(),
            item: uploadedPrimaryAttachment.uri,
            type: uploadedPrimaryAttachment.mimeType,
            ...(license && { license })
          }
        });
      }

      return null;
    },
    [
      articleTitle,
      attachments,
      audioPost,
      contentWarning,
      embedUrl,
      kind,
      license,
      mintLink,
      transaction,
      videoDurationInSeconds,
      videoThumbnail
    ]
  );

  return getMetadata;
};

export default usePostMetadata;
