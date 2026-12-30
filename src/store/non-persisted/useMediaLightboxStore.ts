import { flushSync } from "react-dom";
import { setFeedVideoOverlaySuspended } from "@/helpers/feedVideoPlaybackCoordinator";
import { postHasLightboxVideo } from "@/helpers/mediaLightbox/getPostLightboxMediaItems";
import { prefetchReelsMediaLightbox } from "@/helpers/mediaLightbox/prefetchReelsMediaLightbox";
import { clearReelsImageHandoff } from "@/helpers/mediaLightbox/reelsImageHandoff";
import type { MediaLightboxOpenOrigin } from "@/helpers/mediaLightbox/reelsOpenTransition";
import { clearReelsPlaybackHandoff } from "@/helpers/mediaLightbox/reelsPlaybackHandoff";
import { resolveMediaLightboxPosts } from "@/helpers/mediaLightbox/resolveMediaLightboxPosts";
import type { AnyPostFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

type MediaLightboxPlaylistMode = "ambient" | "homeGroupVideos";

interface MediaLightboxState {
  ambientOnNearEnd: (() => void) | null;
  feedPosts: AnyPostFragment[];
  feedSourceId: string | null;
  hasMoreReels: boolean;
  isContentReady: boolean;
  isLoadingMore: boolean;
  isOpenShellSettled: boolean;
  onNearEnd: (() => void) | null;
  isOpen: boolean;
  openOrigin: MediaLightboxOpenOrigin | null;
  playlistMode: MediaLightboxPlaylistMode;
  posts: AnyPostFragment[];
  seedPostId: string | null;
  startMediaIndex: number;
  /** Feed→Reels handoff: seconds into the seed video, one-shot. */
  startPlaybackTime: number | null;
  registerFeed: (
    sourceId: string,
    posts: AnyPostFragment[],
    onNearEnd?: (() => void) | null
  ) => void;
  clearFeed: (sourceId: string) => void;
  open: (input: {
    post: AnyPostFragment;
    mediaIndex?: number;
    origin?: MediaLightboxOpenOrigin | null;
    startPlaybackTime?: number | null;
  }) => void;
  consumeStartPlaybackTime: () => number | null;
  markContentReady: () => void;
  markOpenShellSettled: () => void;
  setLoadingMore: (loading: boolean) => void;
  setHasMoreReels: (hasMore: boolean) => void;
  applyHomeGroupVideoPlaylist: (
    posts: AnyPostFragment[],
    onNearEnd?: (() => void) | null,
    hasMore?: boolean
  ) => void;
  appendHomeGroupVideoPosts: (posts: AnyPostFragment[]) => void;
  close: () => void;
}

const normalizeStartPlaybackTime = (
  value: number | null | undefined
): number | null => {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }

  return value;
};

const resolveSeedPostId = (post: AnyPostFragment): string => {
  if (post.__typename === "Repost") {
    return post.repostOf?.id ?? post.id;
  }

  return post.id;
};

/** Set in `open()` before React paints the Dialog, so leftover outside-close can be ignored. */
let mediaLightboxOpenedAtMs = 0;

export const getMediaLightboxOpenedAtMs = (): number => mediaLightboxOpenedAtMs;

const { store: mediaLightboxStore, useStore: useMediaLightboxStore } =
  createTrackedStore<MediaLightboxState>((set, get) => ({
    ambientOnNearEnd: null,
    appendHomeGroupVideoPosts: (posts) => {
      const state = get();

      if (
        !state.isOpen ||
        state.playlistMode !== "homeGroupVideos" ||
        posts.length === 0
      ) {
        return;
      }

      const existingIds = new Set(
        state.posts.map((post) => resolveSeedPostId(post))
      );
      const nextPosts = [...state.posts];

      for (const post of posts) {
        const id = resolveSeedPostId(post);

        if (existingIds.has(id)) {
          continue;
        }

        existingIds.add(id);
        nextPosts.push(post);
      }

      if (nextPosts.length === state.posts.length) {
        return;
      }

      set({ posts: nextPosts });
    },
    applyHomeGroupVideoPlaylist: (posts, onNearEnd = null, hasMore = false) => {
      const state = get();

      if (!state.isOpen || posts.length === 0 || !state.seedPostId) {
        return;
      }

      // Never fall back to posts[0] — that promotes a random feed item over the
      // post the user actually opened.
      const seed =
        state.posts.find(
          (entry) => resolveSeedPostId(entry) === state.seedPostId
        ) ??
        state.feedPosts.find(
          (entry) => resolveSeedPostId(entry) === state.seedPostId
        );

      if (!seed) {
        return;
      }

      const seedId = resolveSeedPostId(seed);
      const withoutSeed = posts.filter(
        (entry) => resolveSeedPostId(entry) !== seedId
      );

      set({
        hasMoreReels: hasMore,
        isLoadingMore: false,
        onNearEnd,
        playlistMode: "homeGroupVideos",
        posts: [seed, ...withoutSeed]
      });
    },
    clearFeed: (sourceId) => {
      const state = get();

      if (state.feedSourceId !== sourceId) {
        return;
      }

      set({
        ambientOnNearEnd: null,
        feedPosts: [],
        feedSourceId: null,
        onNearEnd:
          state.playlistMode === "homeGroupVideos" ? state.onNearEnd : null
      });
    },
    close: () => {
      mediaLightboxOpenedAtMs = 0;
      clearReelsPlaybackHandoff();
      clearReelsImageHandoff();
      set({
        hasMoreReels: false,
        isContentReady: false,
        isLoadingMore: false,
        isOpen: false,
        isOpenShellSettled: false,
        onNearEnd: get().ambientOnNearEnd,
        openOrigin: null,
        playlistMode: "ambient",
        posts: [],
        seedPostId: null,
        startMediaIndex: 0,
        startPlaybackTime: null
      });
    },
    consumeStartPlaybackTime: () => {
      const startPlaybackTime = get().startPlaybackTime;

      if (startPlaybackTime == null) {
        return null;
      }

      set({ startPlaybackTime: null });
      return startPlaybackTime;
    },
    feedPosts: [],
    feedSourceId: null,
    hasMoreReels: false,
    isContentReady: false,
    isLoadingMore: false,
    isOpen: false,
    isOpenShellSettled: false,
    markContentReady: () => {
      if (!get().isOpen || get().isContentReady) {
        return;
      }

      set({ isContentReady: true });
    },
    markOpenShellSettled: () => {
      if (!get().isOpen || get().isOpenShellSettled) {
        return;
      }

      set({ isOpenShellSettled: true });
    },
    onNearEnd: null,
    open: ({
      post,
      mediaIndex = 0,
      origin = null,
      startPlaybackTime = null
    }) => {
      mediaLightboxOpenedAtMs = Date.now();
      // Start the lazy chunk before React mounts Suspense so the first open
      // does not wait an extra tick behind the state update.
      prefetchReelsMediaLightbox({
        includeVideo: postHasLightboxVideo(post)
      });

      const { ambientOnNearEnd, feedPosts } = get();
      const resolved = resolveMediaLightboxPosts(post, feedPosts);
      const posts = resolved.length > 0 ? resolved : [post];
      const seed =
        posts.find(
          (entry) => resolveSeedPostId(entry) === resolveSeedPostId(post)
        ) ?? post;
      const nextState = {
        hasMoreReels: Boolean(ambientOnNearEnd),
        isContentReady: false,
        isLoadingMore: false,
        isOpen: true,
        isOpenShellSettled: false,
        onNearEnd: ambientOnNearEnd,
        openOrigin: origin ?? null,
        playlistMode: "ambient" as const,
        posts,
        seedPostId: resolveSeedPostId(seed),
        startMediaIndex: Math.max(0, mediaIndex),
        startPlaybackTime: normalizeStartPlaybackTime(startPlaybackTime)
      };

      // Paint the overlay in the same user gesture so the leftover click
      // cannot hit the feed, and the first frame is not a paused video gap.
      if (typeof document === "undefined") {
        set(nextState);
        setFeedVideoOverlaySuspended(true);
        return;
      }

      // Paint the overlay first, then pause the feed player so the tap is not
      // a frozen frame waiting on the Reels chunk.
      flushSync(() => {
        set(nextState);
      });
      setFeedVideoOverlaySuspended(true);
    },
    openOrigin: null,
    playlistMode: "ambient",
    posts: [],
    registerFeed: (sourceId, posts, onNearEnd = null) => {
      set((state) => {
        const nextState: Partial<MediaLightboxState> = {
          ambientOnNearEnd: onNearEnd,
          feedPosts: posts,
          feedSourceId: sourceId
        };

        if (state.playlistMode === "homeGroupVideos") {
          return nextState;
        }

        nextState.onNearEnd = onNearEnd;

        if (state.isOpen && state.seedPostId) {
          const seed =
            posts.find(
              (entry) => resolveSeedPostId(entry) === state.seedPostId
            ) ??
            state.posts.find(
              (entry) => resolveSeedPostId(entry) === state.seedPostId
            );

          if (seed) {
            nextState.posts = resolveMediaLightboxPosts(seed, posts);
          }
        }

        return nextState;
      });
    },
    seedPostId: null,
    setHasMoreReels: (hasMoreReels) => set({ hasMoreReels }),
    setLoadingMore: (isLoadingMore) => set({ isLoadingMore }),
    startMediaIndex: 0,
    startPlaybackTime: null
  }));

export { mediaLightboxStore, useMediaLightboxStore };
