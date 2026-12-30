import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import {
  PauseIcon,
  PlayIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon
} from "@heroicons/react/24/solid";
import type { Src } from "@livepeer/react";
import {
  memo,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import { Link } from "react-router";
import PostActions from "@/components/Post/Actions";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import FollowUnfollowButton from "@/components/Shared/Account/FollowUnfollowButton";
import { LikeIcon } from "@/components/Shared/Icons/LikeIcon";
import ReelsCaption from "@/components/Shared/MediaLightbox/ReelsCaption";
import ReelsImageMedia from "@/components/Shared/MediaLightbox/ReelsImageMedia";
import ReelsVideoControls, {
  type ReelsVideoFeedbackKind,
  ReelsVideoHotkeys,
  ReelsVideoMinimalProgress
} from "@/components/Shared/MediaLightbox/ReelsVideoControls";
import ReelsVideoSlide from "@/components/Shared/MediaLightbox/ReelsVideoSlide";
import {
  REELS_CHROME_LEADING_INSET_CLASS,
  REELS_CHROME_TOP_INSET_CLASS,
  REELS_PILL_BADGE_CLASS,
  REELS_TOP_SCRIM_CLASS,
  reelsChromeControlButtonClassName
} from "@/components/Shared/MediaLightbox/reelsChromeControls";
import {
  ReelsVideoSessionProvider,
  useOptionalReelsVideoSession
} from "@/components/Shared/MediaLightbox/reelsVideoSession";
import Slug from "@/components/Shared/Slug";
import { AvatarImage } from "@/components/Shared/UI/Image";
import {
  PostExclusiveReactionProvider,
  usePostReactionAction
} from "@/context/PostExclusiveReactionContext";
import { TRANSFORMS } from "@/data/constants";
import { buildPostAuthIntent } from "@/helpers/buildGuestAuthIntent";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import getPostData from "@/helpers/getPostData";
import { hapticPress, hapticSelection } from "@/helpers/haptics";
import {
  getPostLightboxMediaItems,
  getTargetPostForLightbox,
  type PostLightboxMediaItem
} from "@/helpers/mediaLightbox/getPostLightboxMediaItems";
import { getReelsPlaybackHandoff } from "@/helpers/mediaLightbox/reelsPlaybackHandoff";
import { openLoginModal } from "@/helpers/openLoginModal";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useLocale } from "@/hooks/useLocale";
import useRecordPostViewOnDwell from "@/hooks/useRecordPostViewOnDwell";
import useRelativeTimeLabel from "@/hooks/useRelativeTimeLabel";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import { useMediaLightboxStore } from "@/store/non-persisted/useMediaLightboxStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const DOUBLE_TAP_WINDOW_MS = 230;
const LONG_PRESS_MS = 420;
const FEEDBACK_FLASH_MS = 650;

interface ReelsMediaSlideProps {
  chromeVisible: boolean;
  isActive: boolean;
  onAspectRatioChange?: (ratio: number) => void;
  onCloseAndNavigate: () => void;
  onCommentClick?: (post: PostFragment) => void;
  /** Fires once the visible media painted its first frame. */
  onMediaSettled?: () => void;
  onPlaybackRateChange?: (rate: number) => void;
  onToggleChrome: () => void;
  playbackRate?: number;
  post: AnyPostFragment;
  startMediaIndex: number;
}

type StageFeedback = ReelsVideoFeedbackKind | "like";

const VideoStageOverlay = ({
  chromeVisible,
  feedback,
  isActive,
  onClearFeedback,
  onToggleChrome,
  onTriggerFeedback,
  post
}: {
  chromeVisible: boolean;
  feedback: StageFeedback | null;
  isActive: boolean;
  onClearFeedback: () => void;
  onToggleChrome: () => void;
  onTriggerFeedback: (kind: StageFeedback) => void;
  post: PostFragment;
}) => {
  const { t } = useLocale();
  const session = useOptionalReelsVideoSession();
  const { currentAccount } = useAccountStore();
  const { handleToggle, hasReacted } = usePostReactionAction();
  const tapTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const didLongPressRef = useRef(false);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current != null) {
        window.clearTimeout(tapTimerRef.current);
      }
      if (longPressTimerRef.current != null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const handlePointerDown = () => {
    didLongPressRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      didLongPressRef.current = true;
      onToggleChrome();
    }, LONG_PRESS_MS);
  };

  const cancelLongPress = () => {
    if (longPressTimerRef.current != null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleTap = () => {
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      return;
    }

    // If chrome was hidden, a single tap immediately restores controls.
    if (!chromeVisible) {
      onToggleChrome();
      return;
    }

    if (tapTimerRef.current != null) {
      window.clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;

      // Double-tap → Like!
      if (!currentAccount) {
        openLoginModal(buildPostAuthIntent(post, "like"));
        return;
      }

      hapticPress();
      onTriggerFeedback("like");
      if (!hasReacted) {
        void handleToggle();
      }
      return;
    }

    tapTimerRef.current = window.setTimeout(() => {
      tapTimerRef.current = null;
      if (!session?.hasVideo) {
        return;
      }
      hapticSelection();
      const willPlay = !session.isPlaying;
      session.togglePlay();
      onTriggerFeedback(willPlay ? "play" : "pause");
    }, DOUBLE_TAP_WINDOW_MS);
  };

  useEffect(() => {
    if (!feedback) {
      return;
    }

    const timeoutId = window.setTimeout(onClearFeedback, FEEDBACK_FLASH_MS);
    return () => window.clearTimeout(timeoutId);
  }, [feedback, onClearFeedback]);

  const showPausedBadge =
    isActive && Boolean(session?.hasVideo) && !session?.isPlaying && !feedback;

  return (
    <>
      <button
        aria-label={
          session?.isPlaying ? t("shared.video.pause") : t("shared.video.play")
        }
        className="absolute inset-0 z-local cursor-pointer border-0 bg-transparent p-0"
        onClick={handleTap}
        onPointerCancel={cancelLongPress}
        onPointerDown={handlePointerDown}
        onPointerUp={cancelLongPress}
        type="button"
      />

      {showPausedBadge ? (
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 z-local flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white shadow-[0_8px_32px_rgba(0,0,0,0.45)] ring-1 ring-white/25 backdrop-blur-md"
        >
          <PlayIcon className="ml-1 size-icon-3xl" />
        </div>
      ) : null}

      {feedback ? (
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 z-sticky flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white shadow-[0_8px_32px_rgba(0,0,0,0.5)] ring-1 ring-white/20 backdrop-blur-md"
        >
          {feedback === "like" ? (
            <LikeIcon className="size-icon-3xl" large solid />
          ) : feedback === "play" ? (
            <PlayIcon className="ml-1 size-icon-3xl" />
          ) : feedback === "pause" ? (
            <PauseIcon className="size-icon-3xl" />
          ) : feedback === "mute" ? (
            <SpeakerXMarkIcon className="size-icon-2xl" />
          ) : feedback === "unmute" ? (
            <SpeakerWaveIcon className="size-icon-2xl" />
          ) : feedback === "seekBack" ? (
            <span className="font-semibold text-sm tabular-nums">-5s</span>
          ) : (
            <span className="font-semibold text-sm tabular-nums">+5s</span>
          )}
        </div>
      ) : null}
    </>
  );
};

const AutoMutedUnmutePill = ({
  chromeVisible,
  hasCarousel,
  isActive
}: {
  chromeVisible: boolean;
  hasCarousel: boolean;
  isActive: boolean;
}) => {
  const { t } = useLocale();
  const session = useOptionalReelsVideoSession();

  if (
    !isActive ||
    !chromeVisible ||
    !session?.hasVideo ||
    !session.isMuted ||
    !session.isPlaying
  ) {
    return null;
  }

  return (
    <button
      aria-label={t("common.accessibility.unmute")}
      className={cn(
        REELS_PILL_BADGE_CLASS,
        "pointer-events-auto absolute z-sticky cursor-pointer transition-colors duration-150 ease-standard hover:bg-black/70",
        REELS_CHROME_TOP_INSET_CLASS,
        hasCarousel
          ? "left-[max(4.75rem,calc(env(safe-area-inset-left,0px)+4.5rem))]"
          : REELS_CHROME_LEADING_INSET_CLASS
      )}
      onClick={(event) => {
        stopEventPropagation(event);
        hapticSelection();
        session.toggleMute();
      }}
      type="button"
    >
      <SpeakerXMarkIcon aria-hidden className="size-icon-sm text-white/90" />
      <span>{t("common.reels.unmute")}</span>
    </button>
  );
};

const MediaPage = ({
  chromeVisible,
  feedback,
  isActive,
  item,
  onAspectRatioChange,
  onClearFeedback,
  onMediaSettled,
  onToggleChrome,
  onTriggerFeedback,
  onZoomChange,
  playbackSrc,
  post,
  toggleChromeLabel
}: {
  chromeVisible: boolean;
  feedback: StageFeedback | null;
  isActive: boolean;
  item: PostLightboxMediaItem;
  onAspectRatioChange?: (ratio: number) => void;
  onClearFeedback: () => void;
  onMediaSettled?: () => void;
  onToggleChrome: () => void;
  onTriggerFeedback: (kind: StageFeedback) => void;
  onZoomChange?: (isZoomed: boolean) => void;
  playbackSrc?: Src[] | null;
  post: PostFragment;
  toggleChromeLabel: string;
}) => {
  if (item.type === "Video") {
    return (
      <div className="relative flex size-full min-h-0 items-center justify-center overflow-hidden bg-black">
        <div className="pointer-events-none relative z-local flex size-full min-h-0 items-center justify-center bg-black">
          <ReelsVideoSlide
            isActive={isActive}
            onSettled={isActive ? onMediaSettled : undefined}
            playbackSrc={playbackSrc}
            posterUri={item.posterUri}
            uri={item.uri}
          />
        </div>
        <VideoStageOverlay
          chromeVisible={chromeVisible}
          feedback={feedback}
          isActive={isActive}
          onClearFeedback={onClearFeedback}
          onToggleChrome={onToggleChrome}
          onTriggerFeedback={onTriggerFeedback}
          post={post}
        />
      </div>
    );
  }

  return (
    <ReelsImageMedia
      isActive={isActive}
      item={item}
      onAspectRatioChange={onAspectRatioChange}
      onMediaSettled={isActive ? onMediaSettled : undefined}
      onToggleChrome={onToggleChrome}
      onZoomChange={onZoomChange}
      toggleChromeLabel={toggleChromeLabel}
    />
  );
};

const ReelsMediaSlide = ({
  chromeVisible,
  isActive,
  onAspectRatioChange,
  onCloseAndNavigate,
  onCommentClick,
  onMediaSettled,
  onPlaybackRateChange,
  onToggleChrome,
  playbackRate = 1,
  post,
  startMediaIndex
}: ReelsMediaSlideProps) => {
  const { locale, t } = useLocale();
  const seedPostId = useMediaLightboxStore().seedPostId;
  const startPlaybackTime = useMediaLightboxStore().startPlaybackTime;
  const consumeStartPlaybackTime =
    useMediaLightboxStore().consumeStartPlaybackTime;
  const targetPost = getTargetPostForLightbox(post);
  const items = getPostLightboxMediaItems(post);
  const horizontalRef = useRef<HTMLDivElement>(null);
  const [mediaIndex, setMediaIndex] = useState(() =>
    Math.min(Math.max(startMediaIndex, 0), Math.max(items.length - 1, 0))
  );
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [feedback, setFeedback] = useState<StageFeedback | null>(null);
  const hasCarousel = items.length > 1;
  const canGoPrevious = mediaIndex > 0;
  const canGoNext = mediaIndex < items.length - 1;
  const relativeTimeLabel = useRelativeTimeLabel(
    targetPost?.timestamp ? new Date(targetPost.timestamp) : null,
    locale
  );

  const handleClearFeedback = useCallback(() => {
    setFeedback(null);
  }, []);

  const handleTriggerFeedback = useCallback((kind: StageFeedback) => {
    setFeedback(kind);
  }, []);

  const scrollToMediaIndex = useCallback(
    (nextIndex: number, smooth = true) => {
      const node = horizontalRef.current;
      const clamped = Math.min(
        Math.max(nextIndex, 0),
        Math.max(items.length - 1, 0)
      );

      setMediaIndex(clamped);

      if (!node) {
        return;
      }

      node.scrollTo({
        behavior: smooth ? "smooth" : "auto",
        left: clamped * node.clientWidth
      });
    },
    [items.length]
  );

  const handlePreviousMedia = useCallback(() => {
    if (!canGoPrevious) {
      return;
    }

    hapticSelection();
    scrollToMediaIndex(mediaIndex - 1);
  }, [canGoPrevious, mediaIndex, scrollToMediaIndex]);

  const handleNextMedia = useCallback(() => {
    if (!canGoNext) {
      return;
    }

    hapticSelection();
    scrollToMediaIndex(mediaIndex + 1);
  }, [canGoNext, mediaIndex, scrollToMediaIndex]);

  useEffect(() => {
    const node = horizontalRef.current;

    if (!node || !hasCarousel) {
      return;
    }

    const handleScroll = () => {
      const nextIndex = Math.round(
        node.scrollLeft / Math.max(node.clientWidth, 1)
      );
      setMediaIndex(Math.min(Math.max(nextIndex, 0), items.length - 1));
    };

    node.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      node.removeEventListener("scroll", handleScroll);
    };
  }, [hasCarousel, items.length]);

  useEffect(() => {
    const node = horizontalRef.current;

    if (!node || !hasCarousel || !isActive) {
      return;
    }

    const nextIndex = Math.min(
      Math.max(startMediaIndex, 0),
      Math.max(items.length - 1, 0)
    );
    setMediaIndex(nextIndex);
    node.scrollTo({
      behavior: "auto",
      left: nextIndex * node.clientWidth
    });
  }, [hasCarousel, isActive, items.length, startMediaIndex]);

  useEffect(() => {
    if (!isActive) {
      setCaptionExpanded(false);
      setIsImageZoomed(false);
      setFeedback(null);
    }
  }, [isActive]);

  useHotkeys("arrowleft", handlePreviousMedia, {
    enabled: isActive && hasCarousel && canGoPrevious
  });
  useHotkeys("arrowright", handleNextMedia, {
    enabled: isActive && hasCarousel && canGoNext
  });

  useRecordPostViewOnDwell(
    targetPost?.id,
    targetPost?.author?.address,
    isActive && Boolean(targetPost?.id)
  );

  const toggleChromeLabel = chromeVisible
    ? t("common.reels.hideControls")
    : t("common.reels.showControls");

  if (!targetPost) {
    return <div className="size-full bg-black" />;
  }

  const { name, username, link } = getAccount(targetPost.author);
  const captionContent = getPostData(targetPost.metadata)?.content ?? "";
  const postPath = `/posts/${targetPost.slug}`;
  const activeMedia = items[mediaIndex] ?? items[0];
  const isVideoActive = isActive && activeMedia?.type === "Video";
  const initialPlaybackTime =
    isActive && targetPost.id === seedPostId ? startPlaybackTime : null;
  const seedPlaybackSrc = getReelsPlaybackHandoff(targetPost.id);
  const effectiveChromeVisible = chromeVisible && !isImageZoomed;

  const chromeBody = (
    <div className="pointer-events-auto mx-auto flex max-h-[min(70dvh,36rem)] w-full max-w-full flex-col overflow-visible overscroll-none px-4 md:px-5">
      <div
        className={cn(
          "space-y-2",
          captionExpanded
            ? "min-h-0 overflow-y-auto overscroll-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            : "overflow-visible"
        )}
      >
        {hasCarousel ? (
          <nav
            aria-label={formatTranslation(
              t("common.accessibility.imagePosition"),
              {
                current: mediaIndex + 1,
                total: items.length
              }
            )}
            className="flex h-5 items-center justify-center gap-0.5"
          >
            {items.map((item, index) => (
              <button
                aria-current={index === mediaIndex ? "true" : undefined}
                aria-label={formatTranslation(
                  t("common.accessibility.imagePosition"),
                  {
                    current: index + 1,
                    total: items.length
                  }
                )}
                className="inline-flex h-6 items-center justify-center rounded-full px-1.5 outline-none focus-visible:bg-white/20"
                key={item.id}
                onClick={() => {
                  hapticSelection();
                  scrollToMediaIndex(index);
                }}
                type="button"
              >
                <span
                  aria-hidden
                  className={cn(
                    "h-1.5 rounded-full transition-[width,background-color]",
                    index === mediaIndex ? "w-4 bg-white" : "w-1.5 bg-white/40"
                  )}
                />
              </button>
            ))}
          </nav>
        ) : null}

        <div className="flex items-center gap-x-2.5">
          <Link
            aria-label={name}
            className="flex min-h-9 min-w-0 flex-1 items-center gap-x-2.5"
            onClick={onCloseAndNavigate}
            to={link}
          >
            <AvatarImage
              className="size-8 shrink-0 rounded-avatar ring-1 ring-white/30"
              src={getAvatar(targetPost.author, TRANSFORMS.AVATAR_SMALL)}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-white leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                <AccountNameWithPremiumBadge
                  address={targetPost.author.address}
                  name={name}
                  nameClassName="text-white"
                />
              </span>
              <span className="mt-0.5 flex min-w-0 items-center gap-1 text-white/80 text-xs leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                <Slug
                  className="truncate text-white/80"
                  prefix="@"
                  slug={username}
                />
                {relativeTimeLabel ? (
                  <>
                    <span aria-hidden className="shrink-0 text-white/50">
                      ·
                    </span>
                    <span className="shrink-0 whitespace-nowrap">
                      {relativeTimeLabel}
                    </span>
                  </>
                ) : null}
              </span>
            </span>
          </Link>
          <div className="dark shrink-0">
            <FollowUnfollowButton
              account={targetPost.author}
              buttonClassName="h-8 min-h-8 rounded-full border-white/40 bg-black/50 px-3 py-0 text-white text-xs backdrop-blur-sm hover:border-white/60 hover:bg-black/70 hover:!text-white dark:border-white/40 dark:text-white dark:hover:border-white/60 dark:hover:bg-black/70 dark:hover:!text-white"
              followVariant="primary"
              small
              useFullLabels
            />
          </div>
        </div>

        <ReelsCaption
          content={captionContent}
          expanded={captionExpanded}
          isActive={isActive}
          mentions={targetPost.mentions}
          onCloseAndNavigate={onCloseAndNavigate}
          onExpandedChange={setCaptionExpanded}
          postId={targetPost.id}
          postPath={postPath}
        />
      </div>

      <div className="shrink-0 space-y-2.5 pt-1.5 md:space-y-2 md:pt-1.5">
        <ReelsVideoControls isActive={isActive} />

        <div className="dark max-w-full overflow-visible">
          <Suspense fallback={null}>
            <PostActions
              className="mt-0"
              layout="reels"
              onCommentClick={onCommentClick}
              post={post}
              shareReactionProvider
            />
          </Suspense>
        </div>
      </div>
    </div>
  );

  return (
    <PostExclusiveReactionProvider post={targetPost}>
      <ReelsVideoSessionProvider
        initialPlaybackTime={initialPlaybackTime}
        isActive={isVideoActive}
        onAspectRatioChange={isActive ? onAspectRatioChange : undefined}
        onInitialPlaybackTimeApplied={consumeStartPlaybackTime}
        onPlaybackRateChange={onPlaybackRateChange}
        playbackRate={playbackRate}
      >
        <ReelsVideoHotkeys
          enabled={isVideoActive}
          hasCarousel={hasCarousel}
          onFeedback={handleTriggerFeedback}
        />
        <div className="relative flex size-full min-h-0 flex-col overflow-hidden bg-transparent">
          <div className="relative min-h-0 flex-1 bg-black">
            {items.length <= 1 ? (
              items[0] ? (
                <MediaPage
                  chromeVisible={effectiveChromeVisible}
                  feedback={feedback}
                  isActive={isActive}
                  item={items[0]}
                  onAspectRatioChange={
                    isActive ? onAspectRatioChange : undefined
                  }
                  onClearFeedback={handleClearFeedback}
                  onMediaSettled={onMediaSettled}
                  onToggleChrome={onToggleChrome}
                  onTriggerFeedback={handleTriggerFeedback}
                  onZoomChange={setIsImageZoomed}
                  playbackSrc={seedPlaybackSrc}
                  post={targetPost}
                  toggleChromeLabel={toggleChromeLabel}
                />
              ) : null
            ) : (
              <>
                <div
                  className="relative size-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain bg-black [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  ref={horizontalRef}
                >
                  <div className="flex h-full">
                    {items.map((item, index) => (
                      <div
                        className="h-full w-full min-w-full shrink-0 snap-center snap-always"
                        key={item.id}
                      >
                        <MediaPage
                          chromeVisible={effectiveChromeVisible}
                          feedback={feedback}
                          isActive={isActive && mediaIndex === index}
                          item={item}
                          onAspectRatioChange={
                            isActive && mediaIndex === index
                              ? onAspectRatioChange
                              : undefined
                          }
                          onClearFeedback={handleClearFeedback}
                          onMediaSettled={onMediaSettled}
                          onToggleChrome={onToggleChrome}
                          onTriggerFeedback={handleTriggerFeedback}
                          onZoomChange={setIsImageZoomed}
                          playbackSrc={seedPlaybackSrc}
                          post={targetPost}
                          toggleChromeLabel={toggleChromeLabel}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {effectiveChromeVisible ? (
                  <>
                    {canGoPrevious ? (
                      <button
                        aria-label={t("common.accessibility.previousImage")}
                        className={cn(
                          reelsChromeControlButtonClassName,
                          "absolute top-1/2 left-4 z-sticky hidden -translate-y-1/2 bg-black/70 shadow-[0_2px_12px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(255,255,255,0.22)] hover:bg-black/85 md:inline-flex"
                        )}
                        onClick={(event) => {
                          stopEventPropagation(event);
                          handlePreviousMedia();
                        }}
                        type="button"
                      >
                        <ChevronLeftIcon aria-hidden className="size-icon-xl" />
                      </button>
                    ) : null}
                    {canGoNext ? (
                      <button
                        aria-label={t("common.accessibility.nextImage")}
                        className={cn(
                          reelsChromeControlButtonClassName,
                          "absolute top-1/2 right-4 z-sticky hidden -translate-y-1/2 bg-black/70 shadow-[0_2px_12px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(255,255,255,0.22)] hover:bg-black/85 md:inline-flex"
                        )}
                        onClick={(event) => {
                          stopEventPropagation(event);
                          handleNextMedia();
                        }}
                        type="button"
                      >
                        <ChevronRightIcon
                          aria-hidden
                          className="size-icon-xl"
                        />
                      </button>
                    ) : null}
                  </>
                ) : null}
              </>
            )}
          </div>

          <div
            aria-hidden
            className={cn(
              REELS_TOP_SCRIM_CLASS,
              effectiveChromeVisible ? "opacity-100" : "opacity-0"
            )}
          />

          {hasCarousel && effectiveChromeVisible ? (
            <div
              aria-hidden
              className={cn(
                REELS_PILL_BADGE_CLASS,
                "pointer-events-none absolute z-sticky tabular-nums",
                REELS_CHROME_TOP_INSET_CLASS,
                REELS_CHROME_LEADING_INSET_CLASS
              )}
            >
              {mediaIndex + 1} / {items.length}
            </div>
          ) : null}

          <AutoMutedUnmutePill
            chromeVisible={effectiveChromeVisible}
            hasCarousel={hasCarousel}
            isActive={isActive}
          />

          {effectiveChromeVisible ? (
            <div
              className={cn(
                "pointer-events-none absolute inset-x-0 bottom-0 z-local pb-[max(1rem,env(safe-area-inset-bottom,0px))] transition-colors duration-200",
                captionExpanded
                  ? "bg-gradient-to-t from-black via-black/90 to-transparent pt-28"
                  : "bg-gradient-to-t from-black/95 via-black/75 to-transparent pt-20"
              )}
              onClick={stopEventPropagation}
            >
              <div className="pointer-events-auto">{chromeBody}</div>
            </div>
          ) : (
            <ReelsVideoMinimalProgress isActive={isVideoActive} />
          )}
        </div>
      </ReelsVideoSessionProvider>
    </PostExclusiveReactionProvider>
  );
};

export default memo(ReelsMediaSlide);
