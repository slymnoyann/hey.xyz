import { useEffect, useMemo, useRef } from "react";
import {
  collectMediaLightboxPosts,
  extractMediaLightboxPostFromFeedItem
} from "@/helpers/mediaLightbox/resolveMediaLightboxPosts";
import type { AnyPostFragment } from "@/indexer/generated";
import { mediaLightboxStore } from "@/store/non-persisted/useMediaLightboxStore";

interface UseRegisterMediaLightboxFeedOptions<T> {
  sourceId: string;
  items: T[];
  isActive?: boolean;
  onNearEnd?: () => void;
  getPost?: (item: T) => AnyPostFragment | undefined;
}

const useRegisterMediaLightboxFeed = <T>({
  sourceId,
  items,
  isActive = true,
  onNearEnd,
  getPost = extractMediaLightboxPostFromFeedItem as (
    item: T
  ) => AnyPostFragment | undefined
}: UseRegisterMediaLightboxFeedOptions<T>): void => {
  const onNearEndRef = useRef(onNearEnd);
  onNearEndRef.current = onNearEnd;

  const mediaPosts = useMemo(() => {
    const extracted: AnyPostFragment[] = [];

    for (const item of items) {
      const post = getPost(item);

      if (post) {
        extracted.push(post);
      }
    }

    return collectMediaLightboxPosts(extracted);
  }, [getPost, items]);

  const mediaPostsKey = useMemo(
    () => mediaPosts.map((post) => post.id).join("|"),
    [mediaPosts]
  );

  useEffect(() => {
    if (!isActive || !sourceId) {
      return;
    }

    const handleNearEnd = () => {
      void onNearEndRef.current?.();
    };

    mediaLightboxStore
      .getState()
      .registerFeed(sourceId, mediaPosts, handleNearEnd);

    return () => {
      mediaLightboxStore.getState().clearFeed(sourceId);
    };
  }, [isActive, mediaPosts, mediaPostsKey, sourceId]);
};

export default useRegisterMediaLightboxFeed;
