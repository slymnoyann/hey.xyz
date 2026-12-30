import { ArrowsPointingOutIcon, PlayIcon } from "@heroicons/react/24/solid";
import type { Src } from "@livepeer/react";
import {
  lazy,
  memo,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import Spinner from "@/components/Shared/UI/Spinner";
import { useHomeKeepAliveVisible } from "@/context/HomeKeepAliveContext";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import {
  buildFeedLcpSrcSet,
  FEED_LCP_IMAGE_SIZES
} from "@/helpers/feedLcpImage";
import {
  claimFeedVideoPlayback,
  isFeedVideoOverlaySuspended,
  releaseFeedVideoPlayback,
  subscribeFeedVideoOverlaySuspended
} from "@/helpers/feedVideoPlaybackCoordinator";
import imageKit from "@/helpers/imageKit";
import { FOCUS_RING_ON_MEDIA_CLASS } from "@/helpers/interactionStyles";
import { warmLivepeerSrcModule } from "@/helpers/lazyLivepeerSrc";
import { optionalImport } from "@/helpers/lazyWithRetry";
import { prefetchReelsMediaLightbox } from "@/helpers/mediaLightbox/prefetchReelsMediaLightbox";
import {
  type ActivateVideoPayload,
  captureMediaLightboxOrigin
} from "@/helpers/mediaLightbox/reelsOpenTransition";
import { prefersReducedMotion } from "@/helpers/prefersReducedMotion";
import { resolveVideoPosterTransform } from "@/helpers/videoPosterTransform";
import { useLocale } from "@/hooks/useLocale";

const loadVideoPlayer = () => import("./Video");
const VideoPlayer = lazy(() => optionalImport(loadVideoPlayer));

const AUTOPLAY_VISIBILITY_RATIO = 0.55;
const PLAYER_WARM_MARGIN = "600px 0px";

/** Saving data or on 2G: nothing is fetched before the reader gets there. */
const isConstrainedConnection = (): boolean => {
  if (typeof navigator === "undefined") {
    return true;
  }

  const { connection } = navigator as Navigator & {
    connection?: { effectiveType?: string; saveData?: boolean };
  };

  return Boolean(
    connection?.saveData || connection?.effectiveType?.includes("2g")
  );
};

interface LazyVideoProps {
  src: Src[] | null;
  poster?: string;
  previewSrc?: string;
  aspectWidth?: number;
  aspectHeight?: number;
  priority?: boolean;
  /** Grove/HTTP file URL advertised as VideoObject.contentUrl. */
  contentUrl?: string;
  /** Play on this surface; onActivate is expand-only (watch page). */
  playInline?: boolean;
  /** When set, poster/video tap calls this instead of only starting inline playback. */
  onActivate?: (payload?: ActivateVideoPayload) => void;
}

interface VideoPosterProps {
  poster?: string;
  previewSrc?: string;
  aspectWidth: number;
  aspectHeight: number;
  children: ReactNode;
  onClick?: () => void;
  ariaLabel?: string;
  priority?: boolean;
}

const isDirectVideoPreview = (url?: string): boolean => {
  if (!url) {
    return false;
  }

  const normalized = url.toLowerCase();

  return (
    !normalized.includes(".m3u8") &&
    !normalized.includes("application/vnd.apple.mpegurl")
  );
};

const VideoPoster = ({
  poster,
  previewSrc,
  aspectWidth,
  aspectHeight,
  children,
  onClick,
  ariaLabel,
  priority = false
}: VideoPosterProps) => {
  const [hasPosterError, setHasPosterError] = useState(false);
  const [hasPreviewError, setHasPreviewError] = useState(false);
  // Keep feed↔detail poster URL identical so home→post reuses cached bytes
  // (priority only affects fetch/decoding hints, not the CDN transform).
  const posterUrl = poster
    ? imageKit(poster, TRANSFORMS.ATTACHMENT_FEED)
    : undefined;
  // Same candidates as feed images, so a phone takes the 780px poster.
  const posterSrcSet =
    poster && posterUrl
      ? buildFeedLcpSrcSet(
          imageKit(poster, TRANSFORMS.ATTACHMENT_FEED_MOBILE),
          posterUrl
        )
      : undefined;
  const showPoster = Boolean(posterUrl) && !hasPosterError;
  const showVideoPreview =
    !showPoster &&
    isDirectVideoPreview(previewSrc) &&
    !hasPreviewError &&
    Boolean(previewSrc);

  const handlePosterError = useCallback(() => {
    setHasPosterError(true);
  }, []);

  const handlePreviewError = useCallback(() => {
    setHasPreviewError(true);
  }, []);

  // Parent Attachments frame owns width/radius/border; fill it flush.
  const sharedClassName = cn(
    "relative flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit]",
    showPoster || showVideoPreview
      ? "bg-surface-inset dark:bg-surface-raised"
      : "animate-pulse bg-surface-inset motion-reduce:animate-none dark:bg-surface-raised"
  );
  const sharedStyle = { aspectRatio: `${aspectWidth} / ${aspectHeight}` };

  const content = (
    <>
      {showPoster ? (
        <img
          alt=""
          className="absolute inset-0 size-full object-cover"
          decoding={priority ? "sync" : "async"}
          fetchPriority={priority ? "high" : undefined}
          // A poster below the fold waits until it is near the viewport; omit
          // `loading` for eager LCP candidates.
          loading={priority ? undefined : "lazy"}
          onError={handlePosterError}
          sizes={FEED_LCP_IMAGE_SIZES}
          src={posterUrl}
          srcSet={posterSrcSet}
        />
      ) : null}
      {showVideoPreview ? (
        <video
          aria-hidden
          className="absolute inset-0 size-full object-cover"
          height={Math.round(aspectHeight)}
          {...(priority ? {} : ({ loading: "lazy" } as Record<string, string>))}
          muted
          onError={handlePreviewError}
          playsInline
          // Avoid pulling video bytes for a coverless feed poster.
          preload="none"
          src={previewSrc}
          width={Math.round(aspectWidth)}
        />
      ) : null}
      {showPoster || showVideoPreview ? (
        <span className="absolute inset-0 bg-black/25" />
      ) : null}
      {children}
    </>
  );

  if (onClick) {
    return (
      <button
        aria-label={ariaLabel}
        className={sharedClassName}
        onClick={onClick}
        style={sharedStyle}
        type="button"
      >
        {content}
      </button>
    );
  }

  return (
    <div className={sharedClassName} style={sharedStyle}>
      {content}
    </div>
  );
};

const PlayBadge = () => (
  <span className="relative z-local flex size-14 items-center justify-center rounded-full bg-black/50 ring-1 ring-white/25">
    <PlayIcon className="ml-0.5 size-icon-2xl text-white" />
  </span>
);

interface WatchPageVideoProps {
  src: string;
  poster?: string;
  aspectWidth: number;
  aspectHeight: number;
  onExpand?: (payload?: ActivateVideoPayload) => void;
  priority?: boolean;
}

const WatchPageVideo = ({
  src,
  poster,
  aspectWidth,
  aspectHeight,
  onExpand,
  priority = false
}: WatchPageVideoProps) => {
  const { t } = useLocale();
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  // `poster` has no srcset, so make the choice the preloaded <img> makes; a
  // phone otherwise downloads the same picture twice.
  const [posterUrl] = useState(() =>
    poster ? imageKit(poster, resolveVideoPosterTransform()) : undefined
  );

  const handleExpand = () => {
    if (!onExpand) {
      return;
    }

    onExpand({
      currentTime: videoRef.current?.currentTime ?? 0,
      origin: captureMediaLightboxOrigin(containerRef.current, posterUrl)
    });
  };

  return (
    <div
      className="relative size-full overflow-hidden rounded-[inherit] bg-black"
      ref={containerRef}
      style={{ aspectRatio: `${aspectWidth} / ${aspectHeight}` }}
    >
      <video
        className="size-full object-contain"
        controls
        controlsList={onExpand ? "nofullscreen" : undefined}
        height={Math.round(aspectHeight)}
        {...(priority ? {} : ({ loading: "lazy" } as Record<string, string>))}
        playsInline
        poster={posterUrl}
        preload={priority ? "metadata" : "none"}
        ref={videoRef}
        src={src}
        suppressHydrationWarning
        width={Math.round(aspectWidth)}
      />
      {onExpand ? (
        <button
          aria-label={t("common.reels.open")}
          className={cn(
            "absolute top-2.5 right-2.5 z-local inline-flex size-9 items-center justify-center rounded-full bg-black/50 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.2)] backdrop-blur-md transition-[background-color,transform] duration-150 ease-standard before:absolute before:-inset-1 before:content-[''] hover:scale-105 hover:bg-black/70 active:scale-95 motion-reduce:active:scale-100 motion-reduce:hover:scale-100 md:size-10",
            FOCUS_RING_ON_MEDIA_CLASS
          )}
          onClick={handleExpand}
          type="button"
        >
          <ArrowsPointingOutIcon className="size-icon-md" />
        </button>
      ) : null}
    </div>
  );
};

const LazyVideo = ({
  src,
  poster,
  previewSrc,
  aspectWidth = 16,
  aspectHeight = 9,
  priority = false,
  contentUrl,
  playInline = false,
  onActivate
}: LazyVideoProps) => {
  const { t } = useLocale();
  const isHomeVisible = useHomeKeepAliveVisible();
  const containerRef = useRef<HTMLDivElement>(null);
  const playbackIdRef = useRef(Symbol("feed-video"));
  const pauseRef = useRef(() => {});
  const isIntersectingRef = useRef(false);
  const isHomeVisibleRef = useRef(isHomeVisible);
  const overlaySuspendedRef = useRef(isFeedVideoOverlaySuspended());
  const syncActivePlaybackRef = useRef(() => {});
  const watchSrc =
    contentUrl && isDirectVideoPreview(contentUrl)
      ? contentUrl
      : previewSrc && isDirectVideoPreview(previewSrc)
        ? previewSrc
        : undefined;
  const canUseNativeWatchVideo = playInline && Boolean(watchSrc);
  // The tile has no element to observe until its source resolves.
  const hasSource = Boolean(src?.length);
  const [hasStarted, setHasStarted] = useState(playInline);
  const [isActive, setIsActive] = useState(false);
  const [allowAutoplay, setAllowAutoplay] = useState(true);

  isHomeVisibleRef.current = isHomeVisible;

  pauseRef.current = () => {
    setIsActive(false);
  };

  const canAutoplayInline = (): boolean =>
    isHomeVisibleRef.current &&
    !overlaySuspendedRef.current &&
    typeof document !== "undefined" &&
    !document.hidden;

  useEffect(() => {
    setAllowAutoplay(!prefersReducedMotion());
  }, []);

  useEffect(() => {
    if (canUseNativeWatchVideo) {
      return;
    }

    const node = containerRef.current;
    const warm = () => {
      warmLivepeerSrcModule();
      void loadVideoPlayer();

      // Grove videos need about three round trips before the first frame. A
      // paused player fetches the video's index while it is still off screen.
      if (!isConstrainedConnection() && !prefersReducedMotion()) {
        setHasStarted(true);
      }
    };

    if (!node || typeof IntersectionObserver === "undefined") {
      warm();
      return;
    }

    // The player is ~170 KB: a tile far below the fold must not pull it while
    // the first screen is still loading.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          warm();
        }
      },
      {
        // The feed scrolls inside this column, which clips its tiles: a margin
        // on the viewport would never reach one that is still off screen.
        root: node.closest(".main-scroll-column"),
        rootMargin: PLAYER_WARM_MARGIN
      }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [canUseNativeWatchVideo, hasSource]);

  useEffect(() => {
    if (!allowAutoplay || canUseNativeWatchVideo) {
      return;
    }

    const node = containerRef.current;

    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }

    const syncActivePlayback = () => {
      const shouldPlay = isIntersectingRef.current && canAutoplayInline();

      if (!shouldPlay) {
        setIsActive(false);
        releaseFeedVideoPlayback(playbackIdRef.current);
        return;
      }

      if (
        !claimFeedVideoPlayback({
          id: playbackIdRef.current,
          pause: () => pauseRef.current()
        })
      ) {
        setIsActive(false);
        return;
      }

      setHasStarted(true);
      setIsActive(true);
    };

    syncActivePlaybackRef.current = syncActivePlayback;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];

        if (!entry) {
          return;
        }

        isIntersectingRef.current =
          entry.isIntersecting &&
          entry.intersectionRatio >= AUTOPLAY_VISIBILITY_RATIO;
        syncActivePlayback();
      },
      { threshold: [0, AUTOPLAY_VISIBILITY_RATIO, 0.75, 1] }
    );

    observer.observe(node);

    const handleVisibilityChange = () => {
      syncActivePlayback();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      releaseFeedVideoPlayback(playbackIdRef.current);
    };
  }, [allowAutoplay, canUseNativeWatchVideo]);

  useLayoutEffect(() => {
    overlaySuspendedRef.current = isFeedVideoOverlaySuspended();
    const unsubscribe = subscribeFeedVideoOverlaySuspended(() => {
      overlaySuspendedRef.current = isFeedVideoOverlaySuspended();
      syncActivePlaybackRef.current();
    });

    return unsubscribe;
  }, []);

  useLayoutEffect(() => {
    syncActivePlaybackRef.current();
  }, [isHomeVisible]);

  useEffect(() => {
    if (!isActive || !onActivate) {
      return;
    }

    prefetchReelsMediaLightbox({ includeVideo: true });
  }, [isActive, onActivate]);

  if (canUseNativeWatchVideo && watchSrc) {
    return (
      <div className="size-full" ref={containerRef}>
        <WatchPageVideo
          aspectHeight={aspectHeight}
          aspectWidth={aspectWidth}
          onExpand={onActivate}
          poster={poster}
          priority={priority}
          src={watchSrc}
        />
      </div>
    );
  }

  if (!src?.length) {
    return null;
  }

  const activateReels = () => {
    if (!onActivate) {
      return;
    }

    const video = containerRef.current?.querySelector("video");
    const posterUrl = poster
      ? imageKit(poster, TRANSFORMS.ATTACHMENT_FEED)
      : undefined;
    onActivate({
      currentTime: video?.currentTime ?? 0,
      origin: captureMediaLightboxOrigin(containerRef.current, posterUrl)
    });
  };

  const handleManualStart = () => {
    if (onActivate && !playInline) {
      activateReels();
      return;
    }

    if (!canAutoplayInline()) {
      return;
    }

    if (
      !claimFeedVideoPlayback({
        id: playbackIdRef.current,
        pause: () => pauseRef.current()
      })
    ) {
      return;
    }
    setHasStarted(true);
    setIsActive(true);
  };

  return (
    <div className="size-full" ref={containerRef}>
      {hasStarted ? (
        <Suspense
          fallback={
            <VideoPoster
              aspectHeight={aspectHeight}
              aspectWidth={aspectWidth}
              poster={poster}
              previewSrc={previewSrc}
              priority={priority}
            >
              <Spinner className="relative z-local text-white" size="md" />
            </VideoPoster>
          }
        >
          <VideoPlayer
            aspectHeight={aspectHeight}
            aspectWidth={aspectWidth}
            autoPlay
            isActive={isActive}
            onActivate={
              onActivate
                ? (payload) => {
                    onActivate(payload);
                    releaseFeedVideoPlayback(playbackIdRef.current);
                  }
                : undefined
            }
            playInline={playInline}
            poster={poster}
            src={src}
          />
        </Suspense>
      ) : (
        <VideoPoster
          ariaLabel={t("shared.video.play")}
          aspectHeight={aspectHeight}
          aspectWidth={aspectWidth}
          onClick={handleManualStart}
          poster={poster}
          previewSrc={previewSrc}
          priority={priority}
        >
          {allowAutoplay ? null : <PlayBadge />}
        </VideoPoster>
      )}
    </div>
  );
};

export default memo(LazyVideo);
