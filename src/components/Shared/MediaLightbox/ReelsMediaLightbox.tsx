import { useApolloClient } from "@apollo/client";
import { Dialog, DialogPanel, DialogTitle, MenuItem } from "@headlessui/react";
import {
  ArrowTopRightOnSquareIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  EyeIcon,
  EyeSlashIcon,
  ForwardIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { Link, useLocation } from "react-router";
import ReelsMediaSlide from "@/components/Shared/MediaLightbox/ReelsMediaSlide";
import ReelsSwipeHint from "@/components/Shared/MediaLightbox/ReelsSwipeHint";
import {
  REELS_CHROME_TOP_INSET_CLASS,
  REELS_CHROME_TRAILING_INSET_CLASS,
  REELS_PILL_BADGE_CLASS,
  REELS_SCRIM_CLASS,
  reelsChromeControlButtonClassName
} from "@/components/Shared/MediaLightbox/reelsChromeControls";
import Spinner from "@/components/Shared/UI/Spinner";
import Tooltip from "@/components/Shared/UI/Tooltip";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { optionalImport } from "@/helpers/lazyWithRetry";
import {
  getTargetPostForLightbox,
  postHasLightboxVideo
} from "@/helpers/mediaLightbox/getPostLightboxMediaItems";
import {
  REELS_OPEN_EASING,
  REELS_OPEN_IGNORE_POINTER_MS
} from "@/helpers/mediaLightbox/reelsOpenTransition";
import { shouldShowReelsSwipeHint } from "@/helpers/mediaLightbox/reelsSwipeHint";
import { prefersReducedMotion } from "@/helpers/prefersReducedMotion";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import { refreshStalePostActionStats } from "@/helpers/refetchFeedPostActionStats";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import useHomeReelsRecommendation from "@/hooks/useHomeReelsRecommendation";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useLocale } from "@/hooks/useLocale";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import {
  getMediaLightboxOpenedAtMs,
  useMediaLightboxStore
} from "@/store/non-persisted/useMediaLightboxStore";
import { markReelPostWatched } from "@/store/persisted/useReelsWatchedStore";

const NewPostModalHost = lazy(
  () => import("@/components/Composer/NewPostModalHost")
);
const PostMenu = lazy(() =>
  optionalImport(() => import("@/components/Post/Actions/Menu"))
);
const ReelsCommentsDrawer = lazy(
  () => import("@/components/Shared/MediaLightbox/ReelsCommentsDrawer")
);

const REELS_SWIPE_HINT_MS = 1500;
const REELS_CLOSE_MS = 180;
const SEED_ALIGN_MAX_FRAMES = 45;
const IGNORE_DIALOG_CLOSE_MS = 500;
const PLAYBACK_RATES = [1, 1.25, 1.5, 2, 0.75] as const;

const findPostIndex = (
  posts: AnyPostFragment[],
  postId: string | null
): number => {
  if (!postId || posts.length === 0) {
    return -1;
  }

  return posts.findIndex(
    (post) => getTargetPostForLightbox(post)?.id === postId
  );
};

const resolveAlignIndex = (
  posts: AnyPostFragment[],
  preferredPostId: string | null,
  seedPostId: string | null
): number => {
  const preferredIndex = findPostIndex(posts, preferredPostId);

  if (preferredIndex >= 0) {
    return preferredIndex;
  }

  const seedIndex = findPostIndex(posts, seedPostId);

  return seedIndex >= 0 ? seedIndex : 0;
};

const ReelsMediaLightbox = () => {
  const { t } = useLocale();
  const apolloClient = useApolloClient();
  const location = useLocation();
  const {
    close,
    hasMoreReels,
    isLoadingMore,
    isOpen,
    isOpenShellSettled,
    markContentReady,
    onNearEnd,
    openOrigin,
    playlistMode,
    posts,
    seedPostId,
    startMediaIndex
  } = useMediaLightboxStore();
  const showNewPostModal = useNewPostModalStore().show;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const nearEndRequestedForCountRef = useRef(0);
  const openedAtLocationKeyRef = useRef<string | null>(null);
  const openedAtMsRef = useRef(getMediaLightboxOpenedAtMs() || Date.now());
  const suppressDialogCloseRef = useRef(true);
  const swipeHintStartIndexRef = useRef<number | null>(null);
  const currentIndexRef = useRef(0);
  const didPromptSwipeHintRef = useRef(false);
  const seedAlignGenerationRef = useRef(0);
  const seedAlignedRef = useRef(false);
  const alignedSessionKeyRef = useRef<string | null>(null);
  const currentPostIdRef = useRef<string | null>(seedPostId);
  const postsRef = useRef(posts);
  const [currentPostId, setCurrentPostId] = useState<string | null>(seedPostId);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [chromeVisible, setChromeVisible] = useState(true);
  const [hasMountedScroller, setHasMountedScroller] = useState(false);
  const [showSwipeHint, setShowSwipeHint] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [commentsPost, setCommentsPost] = useState<PostFragment | null>(null);
  const [activeMediaAspect, setActiveMediaAspect] = useState<number | null>(
    null
  );
  const openPostsRef = useRef(posts);
  const panelRef = useRef<HTMLDivElement>(null);

  if (isOpen && posts.length > 0) {
    openPostsRef.current = posts;
  }

  currentIndexRef.current = currentIndex;
  currentPostIdRef.current = currentPostId;
  postsRef.current = posts;

  useHomeReelsRecommendation();

  // Seed initial aspect ratio from the feed card origin so landscape videos
  // open straight into the wider desktop theater without a width jump.
  useEffect(() => {
    if (!isOpen) {
      setActiveMediaAspect(null);
      setCommentsPost(null);
      setPlaybackRate(1);
      return;
    }

    if (openOrigin && openOrigin.width > 0 && openOrigin.height > 0) {
      setActiveMediaAspect(openOrigin.width / openOrigin.height);
    }
  }, [isOpen, openOrigin]);

  useLayoutEffect(() => {
    if (isOpen) {
      setIsLeaving(false);
      return;
    }

    if (openPostsRef.current.length === 0 || prefersReducedMotion()) {
      openPostsRef.current = [];
      setIsLeaving(false);
      return;
    }

    setIsLeaving(true);
    const timeoutId = window.setTimeout(() => {
      openPostsRef.current = [];
      setIsLeaving(false);
    }, REELS_CLOSE_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isOpen]);

  /** The viewer stage is black in both themes; browser chrome must match it. */
  const REELS_STAGE_COLOR = "#000000";

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const tags = Array.from(
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
    );
    const previousContent = tags.map((tag) => tag.getAttribute("content"));

    for (const tag of tags) {
      tag.setAttribute("content", REELS_STAGE_COLOR);
    }

    return () => {
      tags.forEach((tag, index) => {
        tag.setAttribute("content", previousContent[index] ?? "");
      });
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isLeaving) {
      return;
    }

    const panel = panelRef.current;

    if (!panel || prefersReducedMotion()) {
      return;
    }

    panel.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: REELS_CLOSE_MS,
      easing: REELS_OPEN_EASING,
      fill: "forwards"
    });
  }, [isLeaving]);

  useEffect(() => {
    if (!isOpen) {
      suppressDialogCloseRef.current = true;
      return;
    }

    suppressDialogCloseRef.current = true;
    const timeoutId = window.setTimeout(() => {
      suppressDialogCloseRef.current = false;
    }, IGNORE_DIALOG_CLOSE_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isOpen]);

  const handleClose = useCallback(() => {
    hapticSelection();
    setCommentsPost(null);
    close();
  }, [close]);

  const handleDialogClose = useCallback(() => {
    if (suppressDialogCloseRef.current) {
      return;
    }

    const openedAt = getMediaLightboxOpenedAtMs() || openedAtMsRef.current;
    if (openedAt > 0 && Date.now() - openedAt < IGNORE_DIALOG_CLOSE_MS) {
      return;
    }

    if (commentsPost) {
      hapticSelection();
      setCommentsPost(null);
      return;
    }

    handleClose();
  }, [commentsPost, handleClose]);

  const handleEscape = useCallback(() => {
    if (commentsPost) {
      hapticSelection();
      setCommentsPost(null);
      return;
    }

    handleClose();
  }, [commentsPost, handleClose]);

  const handleDismissSwipeHint = useCallback(() => {
    setShowSwipeHint(false);
    swipeHintStartIndexRef.current = null;
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setShowSwipeHint(false);
      swipeHintStartIndexRef.current = null;
      didPromptSwipeHintRef.current = false;
      return;
    }

    if (!hasMountedScroller || didPromptSwipeHintRef.current) {
      return;
    }

    if (!shouldShowReelsSwipeHint(posts.length)) {
      return;
    }

    didPromptSwipeHintRef.current = true;
    swipeHintStartIndexRef.current = currentIndexRef.current;
    setShowSwipeHint(true);
  }, [hasMountedScroller, isOpen, posts.length]);

  useEffect(() => {
    if (!showSwipeHint) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      handleDismissSwipeHint();
    }, REELS_SWIPE_HINT_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [handleDismissSwipeHint, showSwipeHint]);

  useEffect(() => {
    if (!showSwipeHint || swipeHintStartIndexRef.current === null) {
      return;
    }

    if (currentIndex !== swipeHintStartIndexRef.current) {
      handleDismissSwipeHint();
    }
  }, [currentIndex, handleDismissSwipeHint, showSwipeHint]);

  useEffect(() => {
    if (!isOpen || !currentPostId) {
      return;
    }

    const activePost = posts.find(
      (post) => getTargetPostForLightbox(post)?.id === currentPostId
    );

    if (!activePost || !postHasLightboxVideo(activePost)) {
      return;
    }

    markReelPostWatched(currentPostId);
  }, [currentPostId, isOpen, posts]);

  // Silently refresh stale action counts and views for the active (and next)
  // Reels slide once swiping settles, so cached feed snapshots stay fresh.
  useEffect(() => {
    if (!isOpen || !currentPostId) {
      return;
    }

    const slideIds: string[] = [currentPostId];
    const nextPost = posts[currentIndex + 1];
    const nextPostId = nextPost ? getTargetPostForLightbox(nextPost)?.id : null;
    if (nextPostId && nextPostId !== currentPostId) {
      slideIds.push(nextPostId);
    }

    const timerId = window.setTimeout(() => {
      void refreshStalePostActionStats(apolloClient, slideIds, {
        includeViews: true
      }).catch(() => {});
    }, 250);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [apolloClient, currentIndex, currentPostId, isOpen, posts]);

  useEffect(() => {
    if (!isOpen) {
      openedAtLocationKeyRef.current = null;
      return;
    }

    if (openedAtLocationKeyRef.current === null) {
      openedAtLocationKeyRef.current = location.key;
      return;
    }

    if (location.key !== openedAtLocationKeyRef.current) {
      close();
    }
  }, [close, isOpen, location.key]);

  const handleToggleChrome = useCallback(() => {
    if (Date.now() - openedAtMsRef.current < REELS_OPEN_IGNORE_POINTER_MS) {
      return;
    }

    hapticSelection();
    setChromeVisible((value) => !value);
  }, []);

  const handleCyclePlaybackRate = useCallback(() => {
    hapticSelection();
    setPlaybackRate((current) => {
      const index = PLAYBACK_RATES.indexOf(
        current as (typeof PLAYBACK_RATES)[number]
      );
      return PLAYBACK_RATES[(index + 1) % PLAYBACK_RATES.length];
    });
  }, []);

  const handleOpenComments = useCallback((post: PostFragment) => {
    setCommentsPost((current) => (current?.id === post.id ? null : post));
  }, []);

  const scrollToIndex = useCallback(
    (nextIndex: number, behavior: ScrollBehavior = "smooth") => {
      const node = scrollerRef.current;

      if (!node || node.clientHeight <= 0) {
        return;
      }

      const clamped = Math.min(Math.max(nextIndex, 0), posts.length - 1);
      node.scrollTo({
        behavior,
        top: clamped * node.clientHeight
      });
    },
    [posts.length]
  );

  const scrollToPostOffset = useCallback(
    (delta: number) => {
      scrollToIndex(currentIndex + delta);
    },
    [currentIndex, scrollToIndex]
  );

  useEffect(() => {
    if (!isOpen) {
      seedAlignGenerationRef.current += 1;
      seedAlignedRef.current = false;
      alignedSessionKeyRef.current = null;
      setHasMountedScroller(false);
      setChromeVisible(true);
      nearEndRequestedForCountRef.current = 0;
      setCurrentIndex(0);
      setCurrentPostId(null);
      return;
    }

    setCurrentPostId(seedPostId);
    setChromeVisible(true);
    openedAtMsRef.current = getMediaLightboxOpenedAtMs() || Date.now();
  }, [isOpen, seedPostId]);

  useEffect(() => {
    if (!isOpen || !seedPostId) {
      return;
    }

    const sessionKey = `${seedPostId}:${playlistMode}`;

    if (alignedSessionKeyRef.current === sessionKey && seedAlignedRef.current) {
      return;
    }

    const generation = ++seedAlignGenerationRef.current;
    seedAlignedRef.current = false;
    setHasMountedScroller(false);

    let rafId = 0;
    let attempts = 0;

    const tryAlign = () => {
      if (generation !== seedAlignGenerationRef.current) {
        return;
      }

      const currentPosts = postsRef.current;

      if (currentPosts.length === 0) {
        if (attempts < SEED_ALIGN_MAX_FRAMES) {
          attempts += 1;
          rafId = window.requestAnimationFrame(tryAlign);
        }
        return;
      }

      const alignIndex = resolveAlignIndex(
        currentPosts,
        currentPostIdRef.current,
        seedPostId
      );
      const alignPostId =
        getTargetPostForLightbox(currentPosts[alignIndex])?.id ?? seedPostId;

      setCurrentIndex(alignIndex);
      setCurrentPostId(alignPostId);
      currentIndexRef.current = alignIndex;
      currentPostIdRef.current = alignPostId;

      const node = scrollerRef.current;

      if (!node || node.clientHeight <= 0) {
        if (attempts < SEED_ALIGN_MAX_FRAMES) {
          attempts += 1;
          rafId = window.requestAnimationFrame(tryAlign);
        }
        return;
      }

      const top = alignIndex * node.clientHeight;
      node.scrollTop = top;

      const aligned = alignIndex === 0 || Math.abs(node.scrollTop - top) <= 1;

      if (!aligned && attempts < SEED_ALIGN_MAX_FRAMES) {
        attempts += 1;
        rafId = window.requestAnimationFrame(tryAlign);
        return;
      }

      seedAlignedRef.current = true;
      alignedSessionKeyRef.current = sessionKey;
      setHasMountedScroller(true);
    };

    rafId = window.requestAnimationFrame(tryAlign);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, playlistMode, seedPostId]);

  useEffect(() => {
    const node = scrollerRef.current;

    if (!isOpen || !node) {
      return;
    }

    const syncFromScroll = () => {
      if (!seedAlignedRef.current || node.clientHeight <= 0) {
        return;
      }

      const index = Math.round(node.scrollTop / node.clientHeight);
      const clamped = Math.min(
        Math.max(index, 0),
        Math.max(posts.length - 1, 0)
      );
      const post = posts[clamped];
      const nextId = post ? (getTargetPostForLightbox(post)?.id ?? null) : null;

      setCurrentIndex(clamped);
      currentIndexRef.current = clamped;

      if (nextId && nextId !== currentPostId) {
        setCurrentPostId(nextId);
        setChromeVisible(true);
        setCommentsPost(null);
        setActiveMediaAspect(null);
      }

      if (
        onNearEnd &&
        posts.length > 0 &&
        clamped >= posts.length - 2 &&
        nearEndRequestedForCountRef.current !== posts.length
      ) {
        nearEndRequestedForCountRef.current = posts.length;
        onNearEnd();
      }
    };

    node.addEventListener("scroll", syncFromScroll, { passive: true });
    return () => {
      node.removeEventListener("scroll", syncFromScroll);
    };
  }, [currentPostId, isOpen, onNearEnd, posts]);

  useEffect(() => {
    if (!isOpen || !seedAlignedRef.current) {
      return;
    }

    const handleResize = () => {
      const node = scrollerRef.current;

      if (!node || node.clientHeight <= 0) {
        return;
      }

      node.scrollTop = currentIndex * node.clientHeight;
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [currentIndex, isOpen]);

  const handlePreviousReel = useCallback(() => {
    hapticSelection();
    scrollToPostOffset(-1);
  }, [scrollToPostOffset]);

  const handleNextReel = useCallback(() => {
    hapticSelection();
    scrollToPostOffset(1);
  }, [scrollToPostOffset]);

  useHotkeys("escape", handleEscape, { enabled: isOpen && !showNewPostModal });
  useHotkeys("arrowup", handlePreviousReel, {
    enabled: isOpen && !showNewPostModal && !commentsPost
  });
  useHotkeys("arrowdown", handleNextReel, {
    enabled: isOpen && !showNewPostModal && !commentsPost
  });
  useHotkeys("h", handleToggleChrome, {
    enabled: isOpen && !showNewPostModal && !commentsPost
  });

  if (isOpen) {
    const openedAt = getMediaLightboxOpenedAtMs();
    if (openedAt > 0) {
      openedAtMsRef.current = openedAt;
    }
  }

  const visiblePosts = isOpen ? posts : isLeaving ? openPostsRef.current : [];
  const activePostEntry = visiblePosts[currentIndex] ?? visiblePosts[0] ?? null;
  const activeTargetPost = activePostEntry
    ? getTargetPostForLightbox(activePostEntry)
    : null;
  const activeHasVideo = activePostEntry
    ? postHasLightboxVideo(activePostEntry)
    : false;

  const menuExtraItems = useMemo(() => {
    if (!activeTargetPost) {
      return null;
    }

    return (
      <>
        {activeHasVideo ? (
          <MenuItem
            as="button"
            className={({ focus }) =>
              cn(
                { "dropdown-active": focus },
                profileOverflowMenuItemClassName,
                "w-[calc(100%-0.75rem)] justify-between gap-4 text-left"
              )
            }
            onClick={(event) => {
              stopEventPropagation(event);
              handleCyclePlaybackRate();
            }}
            type="button"
          >
            <span className="flex items-center gap-2.5">
              <ForwardIcon aria-hidden className="size-icon-sm shrink-0" />
              <span>{t("common.reels.playbackSpeed")}</span>
            </span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 font-semibold text-xs tabular-nums">
              {playbackRate}×
            </span>
          </MenuItem>
        ) : null}

        <MenuItem
          as="button"
          className={({ focus }) =>
            cn(
              { "dropdown-active": focus },
              profileOverflowMenuItemClassName,
              "w-[calc(100%-0.75rem)] justify-between gap-4 text-left"
            )
          }
          onClick={(event) => {
            stopEventPropagation(event);
            handleToggleChrome();
          }}
          type="button"
        >
          <span className="flex items-center gap-2.5">
            {chromeVisible ? (
              <EyeSlashIcon aria-hidden className="size-icon-sm shrink-0" />
            ) : (
              <EyeIcon aria-hidden className="size-icon-sm shrink-0" />
            )}
            <span>
              {chromeVisible
                ? t("common.reels.hideControls")
                : t("common.reels.showControls")}
            </span>
          </span>
          <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-white/70 text-xs">
            H
          </kbd>
        </MenuItem>

        <MenuItem
          as="div"
          className={({ focus }) =>
            cn({ "dropdown-active": focus }, profileOverflowMenuItemClassName)
          }
        >
          <Link
            className="flex w-full items-center gap-2.5"
            onClick={handleClose}
            to={`/posts/${activeTargetPost.slug}`}
          >
            <ArrowTopRightOnSquareIcon
              aria-hidden
              className="size-icon-sm shrink-0"
            />
            <span>{t("post.openPost")}</span>
          </Link>
        </MenuItem>
      </>
    );
  }, [
    activeHasVideo,
    activeTargetPost,
    chromeVisible,
    handleClose,
    handleCyclePlaybackRate,
    handleToggleChrome,
    playbackRate,
    t
  ]);

  if (visiblePosts.length === 0) {
    return null;
  }

  const canGoPrevious = currentIndex > 0;
  const canGoNext = currentIndex < posts.length - 1;
  const isLandscapeMedia =
    activeMediaAspect !== null && activeMediaAspect > 1.15;
  const isRevealed =
    isOpenShellSettled || !openOrigin || prefersReducedMotion();

  const stageWidthClass = isLandscapeMedia
    ? commentsPost
      ? "md:max-w-[min(calc(100vw-25rem),36rem)] lg:max-w-[min(calc(100vw-28rem),46rem)]"
      : "md:max-w-[min(84vw,44rem)] lg:max-w-[min(84vw,54rem)]"
    : "md:max-w-[min(100%,28rem)] lg:max-w-[min(100%,32rem)]";

  return (
    <Dialog
      className={cn(
        "relative z-overlay overscroll-contain",
        isRevealed ? "opacity-100" : "pointer-events-none opacity-0"
      )}
      onClose={handleDialogClose}
      open={isOpen || isLeaving}
    >
      <DialogPanel
        className="fixed inset-0 overflow-hidden bg-transparent"
        ref={panelRef}
      >
        <DialogTitle className="sr-only">{t("common.reels.title")}</DialogTitle>
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0",
            REELS_SCRIM_CLASS
          )}
        />

        <div
          className="relative z-local flex h-dvh w-full items-stretch justify-center gap-4 md:px-4 md:py-4 lg:py-5"
          onClick={handleDialogClose}
        >
          <div
            className={cn(
              "relative h-full w-full max-w-full md:transition-[max-width] md:duration-300 md:ease-standard",
              stageWidthClass
            )}
            onClick={stopEventPropagation}
          >
            <div className="relative h-full w-full overflow-hidden bg-black md:rounded-control md:shadow-[0_24px_80px_rgba(0,0,0,0.65)] md:ring-1 md:ring-white/12 md:ring-inset">
              <div
                className={cn(
                  "pointer-events-auto absolute z-chrome flex items-center gap-3 transition-opacity duration-200",
                  REELS_CHROME_TOP_INSET_CLASS,
                  REELS_CHROME_TRAILING_INSET_CLASS,
                  !chromeVisible && "pointer-events-none opacity-0"
                )}
                onClick={stopEventPropagation}
              >
                {activeTargetPost ? (
                  <Suspense fallback={null}>
                    <PostMenu
                      buttonClassName={cn(
                        reelsChromeControlButtonClassName,
                        "hover:!bg-black/70 [&_svg]:text-white"
                      )}
                      darkSurface
                      extraItems={menuExtraItems}
                      hideFollow
                      menuItemsClassName="z-menu-overlay"
                      post={activeTargetPost}
                      touchTarget="default"
                    />
                  </Suspense>
                ) : null}

                <button
                  aria-label={t("common.accessibility.close")}
                  className={reelsChromeControlButtonClassName}
                  onClick={handleClose}
                  type="button"
                >
                  <XMarkIcon aria-hidden className="size-icon-xl" />
                </button>
              </div>

              {showSwipeHint ? (
                <div className="pointer-events-none absolute inset-x-0 top-1/2 z-sticky flex -translate-y-1/2 justify-center px-4 md:hidden">
                  <ReelsSwipeHint />
                </div>
              ) : null}

              {!canGoNext && posts.length > 1 && chromeVisible ? (
                isLoadingMore ? (
                  <div
                    className={cn(
                      REELS_PILL_BADGE_CLASS,
                      "pointer-events-none absolute left-1/2 z-sticky -translate-x-1/2",
                      REELS_CHROME_TOP_INSET_CLASS
                    )}
                  >
                    <Spinner className="text-white" size="xs" />
                    <span>{t("common.reels.loadingMore")}</span>
                  </div>
                ) : hasMoreReels ? null : (
                  <button
                    className={cn(
                      REELS_PILL_BADGE_CLASS,
                      "pointer-events-auto absolute left-1/2 z-sticky -translate-x-1/2 cursor-pointer hover:bg-black/70",
                      REELS_CHROME_TOP_INSET_CLASS
                    )}
                    onClick={() => {
                      hapticSelection();
                      scrollToIndex(0);
                    }}
                    type="button"
                  >
                    <ArrowUpIcon aria-hidden className="size-icon-xs" />
                    <span>{t("common.reels.backToStart")}</span>
                  </button>
                )
              ) : null}

              <div
                className="h-full w-full snap-y snap-mandatory overflow-y-auto overscroll-y-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                ref={scrollerRef}
              >
                {visiblePosts.map((post, index) => {
                  const targetId =
                    getTargetPostForLightbox(post)?.id ?? post.id;
                  const isActive = currentPostId === targetId;
                  const isSeedSlide = targetId === seedPostId;
                  const shouldMountSlide =
                    isSeedSlide || Math.abs(index - currentIndex) <= 1;

                  return (
                    <div
                      className="h-full min-h-full w-full shrink-0 snap-start snap-always"
                      key={targetId}
                    >
                      {shouldMountSlide ? (
                        <ReelsMediaSlide
                          chromeVisible={chromeVisible}
                          isActive={isActive}
                          onAspectRatioChange={
                            isActive ? setActiveMediaAspect : undefined
                          }
                          onCloseAndNavigate={handleClose}
                          onCommentClick={handleOpenComments}
                          onMediaSettled={
                            isSeedSlide ? markContentReady : undefined
                          }
                          onPlaybackRateChange={setPlaybackRate}
                          onToggleChrome={handleToggleChrome}
                          playbackRate={playbackRate}
                          post={post}
                          startMediaIndex={isSeedSlide ? startMediaIndex : 0}
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            {posts.length > 1 && !commentsPost ? (
              <div
                className={cn(
                  "pointer-events-none absolute top-1/2 left-full z-chrome hidden -translate-y-1/2 flex-col gap-2 pl-3 transition-opacity duration-200 md:flex",
                  !chromeVisible && "opacity-0"
                )}
              >
                <Tooltip
                  content={`${t("common.accessibility.previousReel")} (↑)`}
                  placement="right"
                >
                  <button
                    aria-label={t("common.accessibility.previousReel")}
                    className={cn(
                      reelsChromeControlButtonClassName,
                      "pointer-events-auto",
                      !canGoPrevious && "cursor-not-allowed opacity-40"
                    )}
                    disabled={!canGoPrevious}
                    onClick={handlePreviousReel}
                    type="button"
                  >
                    <ChevronUpIcon aria-hidden className="size-icon-xl" />
                  </button>
                </Tooltip>
                <Tooltip
                  content={`${t("common.accessibility.nextReel")} (↓)`}
                  placement="right"
                >
                  <button
                    aria-label={t("common.accessibility.nextReel")}
                    className={cn(
                      reelsChromeControlButtonClassName,
                      "pointer-events-auto",
                      !canGoNext &&
                        !isLoadingMore &&
                        "cursor-not-allowed opacity-40"
                    )}
                    disabled={!canGoNext}
                    onClick={handleNextReel}
                    type="button"
                  >
                    {!canGoNext && isLoadingMore ? (
                      <Spinner className="text-white" size="xs" />
                    ) : (
                      <ChevronDownIcon aria-hidden className="size-icon-xl" />
                    )}
                  </button>
                </Tooltip>
              </div>
            ) : null}
          </div>

          {commentsPost ? (
            <Suspense fallback={null}>
              <ReelsCommentsDrawer
                onClose={() => setCommentsPost(null)}
                onCloseAndNavigate={handleClose}
                post={commentsPost}
              />
            </Suspense>
          ) : null}
        </div>

        {/* Overlay (not Dialog) so Reels' inert/focus trap cannot block typing. */}
        <Suspense fallback={null}>
          <NewPostModalHost darkSurface mode="overlay" />
        </Suspense>
      </DialogPanel>
    </Dialog>
  );
};

export default memo(ReelsMediaLightbox);
