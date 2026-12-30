type PrefetchOptions = {
  /** Kept for callers; video is now in the same Reels lightbox chunk. */
  includeVideo?: boolean;
};

let lightboxPrefetch: Promise<unknown> | null = null;

/**
 * Warm the Reels lightbox chunk before / as the dialog mounts.
 * Safe to call repeatedly — imports are deduped.
 */
export const prefetchReelsMediaLightbox = (
  _options: PrefetchOptions = {}
): void => {
  if (!lightboxPrefetch) {
    lightboxPrefetch = import(
      "@/components/Shared/MediaLightbox/ReelsMediaLightbox"
    );
  }
};
