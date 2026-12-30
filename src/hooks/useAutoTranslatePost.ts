import useTranslatedPostContent from "@/hooks/useTranslatedPostContent";
import type { Locale } from "@/i18n/types";

interface UseAutoTranslatePostOptions {
  /** First ~200 chars of the post this one replies to or quotes. */
  context?: string | null;
  enabled?: boolean;
  immediate?: boolean;
}

const useAutoTranslatePost = (
  content: string,
  locale: Locale,
  postId: string,
  options: UseAutoTranslatePostOptions = {}
) =>
  useTranslatedPostContent({
    content,
    context: options.context,
    enabled: options.enabled,
    immediate: options.immediate,
    locale,
    postId
  });

export default useAutoTranslatePost;
