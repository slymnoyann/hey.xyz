import { useApolloClient } from "@apollo/client";
import { useEffect, useRef } from "react";
import { isHomeFeedVirtuaCacheKey } from "@/helpers/isHomeFeedVirtuaCacheKey";
import {
  fetchMoreHomeReelsGroupVideos,
  type HomeReelsLoaderSession,
  hasMoreHomeReelsGroupVideos,
  loadInitialHomeReelsGroupVideos
} from "@/helpers/mediaLightbox/homeReelsGroupVideoLoader";
import {
  mediaLightboxStore,
  useMediaLightboxStore
} from "@/store/non-persisted/useMediaLightboxStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

/**
 * When Reels opens from a home tab, load shuffled member-group videos.
 * Falls back to the ambient home media list when unavailable.
 * Profile / group media feeds are left untouched.
 */
const useHomeReelsRecommendation = (): void => {
  const client = useApolloClient();
  const currentAccount = useAccountStore().currentAccount;
  const { feedSourceId, isOpen, seedPostId } = useMediaLightboxStore();
  const sessionRef = useRef<HomeReelsLoaderSession | null>(null);

  useEffect(() => {
    if (!isOpen) {
      sessionRef.current = null;
      return;
    }

    if (!isHomeFeedVirtuaCacheKey(feedSourceId ?? undefined)) {
      return;
    }

    const accountAddress = currentAccount?.address;

    if (!accountAddress || !seedPostId) {
      return;
    }

    if (mediaLightboxStore.getState().playlistMode === "homeGroupVideos") {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const { posts, session } = await loadInitialHomeReelsGroupVideos(
          client,
          accountAddress,
          seedPostId
        );

        if (cancelled) {
          return;
        }

        const state = mediaLightboxStore.getState();

        if (
          !state.isOpen ||
          state.seedPostId !== seedPostId ||
          state.playlistMode === "homeGroupVideos" ||
          !isHomeFeedVirtuaCacheKey(state.feedSourceId ?? undefined)
        ) {
          return;
        }

        if (posts.length === 0) {
          sessionRef.current = null;
          return;
        }

        sessionRef.current = session;

        const handleNearEnd = () => {
          const activeSession = sessionRef.current;

          if (!activeSession || !hasMoreHomeReelsGroupVideos(activeSession)) {
            mediaLightboxStore.getState().setHasMoreReels(false);
            mediaLightboxStore.getState().setLoadingMore(false);
            return;
          }

          mediaLightboxStore.getState().setLoadingMore(true);

          void (async () => {
            try {
              const more = await fetchMoreHomeReelsGroupVideos(
                client,
                activeSession
              );

              if (
                !mediaLightboxStore.getState().isOpen ||
                mediaLightboxStore.getState().playlistMode !== "homeGroupVideos"
              ) {
                return;
              }

              const hasMore = hasMoreHomeReelsGroupVideos(activeSession);
              mediaLightboxStore.getState().setHasMoreReels(hasMore);

              if (more.length > 0) {
                mediaLightboxStore.getState().appendHomeGroupVideoPosts(more);
              }
            } finally {
              mediaLightboxStore.getState().setLoadingMore(false);
            }
          })();
        };

        mediaLightboxStore
          .getState()
          .applyHomeGroupVideoPlaylist(
            posts,
            handleNearEnd,
            hasMoreHomeReelsGroupVideos(session)
          );
      } catch {
        if (!cancelled) {
          sessionRef.current = null;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [client, currentAccount?.address, feedSourceId, isOpen, seedPostId]);
};

export default useHomeReelsRecommendation;
