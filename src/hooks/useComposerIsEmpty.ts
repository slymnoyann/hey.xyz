import { usePostAttachmentStore } from "@/store/non-persisted/post/usePostAttachmentStore";
import {
  DEFAULT_AUDIO_POST,
  usePostAudioStore
} from "@/store/non-persisted/post/usePostAudioStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import { usePostVideoStore } from "@/store/non-persisted/post/usePostVideoStore";

/**
 * Whether the composer holds nothing a user would miss.
 *
 * Prefilling a composer means overwriting whatever is in it, and a draft left
 * mid-thought is the one thing in there that cannot be recovered. Anything that
 * wants to seed the composer with its own text asks this first.
 *
 * Attachments and media count even with empty text: a half-prepared post is
 * still work, so every part of the draft is checked rather than the prose alone.
 */
const useComposerIsEmpty = (): boolean => {
  const { editingPost, postContent, quotedPost } = usePostStore();
  const { attachments, isUploading } = usePostAttachmentStore();
  const { audioPost } = usePostAudioStore();
  const { videoDurationInSeconds, videoThumbnail } = usePostVideoStore();

  return (
    postContent.trim().length === 0 &&
    !editingPost &&
    !quotedPost &&
    attachments.length === 0 &&
    !isUploading &&
    audioPost.title === DEFAULT_AUDIO_POST.title &&
    audioPost.artist === DEFAULT_AUDIO_POST.artist &&
    audioPost.cover === DEFAULT_AUDIO_POST.cover &&
    audioPost.mimeType === DEFAULT_AUDIO_POST.mimeType &&
    videoDurationInSeconds.trim().length === 0 &&
    !videoThumbnail.url &&
    !videoThumbnail.uploading
  );
};

export default useComposerIsEmpty;
