import {
  ArrowPathIcon,
  VideoCameraSlashIcon
} from "@heroicons/react/24/outline";
import type { Src } from "@livepeer/react";
import * as Player from "@livepeer/react/player";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useOptionalReelsVideoSession } from "@/components/Shared/MediaLightbox/reelsVideoSession";
import Spinner from "@/components/Shared/UI/Spinner";
import { TRANSFORMS } from "@/data/constants";
import imageKit from "@/helpers/imageKit";
import { getLivepeerPlaybackId } from "@/helpers/livepeerPlaybackId";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import useLazyLivepeerSrc from "@/hooks/useLazyLivepeerSrc";
import { useLocale } from "@/hooks/useLocale";
import {
  applyPreferredVolumeToVideo,
  getPreferredPlaybackVolume
} from "@/store/persisted/useVideoPlaybackPreferencesStore";

interface ReelsVideoSlideProps {
  uri: string;
  posterUri?: string;
  isActive: boolean;
  playbackSrc?: Src[] | null;
  /** Fires once the first playable frame (or poster) is on screen. */
  onSettled?: () => void;
}

const isDirectVideoUrl = (url: string): boolean => {
  const normalized = url.toLowerCase();

  return (
    !normalized.includes(".m3u8") &&
    !normalized.includes("application/vnd.apple.mpegurl")
  );
};

const AmbientBackdrop = ({ posterUrl }: { posterUrl?: string }) => {
  if (!posterUrl) {
    return null;
  }

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden bg-black"
    >
      <img
        alt=""
        className="size-full scale-110 object-cover opacity-30 blur-3xl saturate-125"
        decoding="async"
        src={posterUrl}
      />
      <div className="absolute inset-0 bg-black/50" />
    </div>
  );
};

const VideoErrorFallback = ({ onRetry }: { onRetry: () => void }) => {
  const { t } = useLocale();

  return (
    <div
      className="pointer-events-auto relative z-local flex size-full flex-col items-center justify-center gap-3 bg-black/85 px-6 text-center text-white"
      onClick={stopEventPropagation}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15">
        <VideoCameraSlashIcon
          aria-hidden
          className="size-icon-xl text-white/80"
        />
      </div>
      <p className="max-w-xs font-medium text-sm text-white/90">
        {t("common.reels.videoLoadFailed")}
      </p>
      <button
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-4 font-medium text-sm text-white ring-1 ring-white/25 transition-colors duration-150 ease-standard hover:bg-white/20"
        onClick={(event) => {
          stopEventPropagation(event);
          onRetry();
        }}
        type="button"
      >
        <ArrowPathIcon aria-hidden className="size-icon-sm" />
        {t("common.retry")}
      </button>
    </div>
  );
};

const DirectVideo = ({
  uri,
  posterUri,
  isActive,
  onSettled
}: {
  uri: string;
  posterUri?: string;
  isActive: boolean;
  onSettled?: () => void;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const session = useOptionalReelsVideoSession();
  const registerVideo = session?.registerVideo;
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const poster = posterUri
    ? imageKit(posterUri, TRANSFORMS.ATTACHMENT)
    : undefined;

  useEffect(() => {
    setHasError(false);
  }, [uri]);

  useEffect(() => {
    if (hasError) {
      registerVideo?.(null);
      return;
    }

    registerVideo?.(videoRef.current);

    return () => {
      registerVideo?.(null);
    };
  }, [attempt, hasError, registerVideo, uri]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video || registerVideo || hasError) {
      return;
    }

    if (isActive) {
      applyPreferredVolumeToVideo(video);
      void video.play().catch(async () => {
        video.muted = true;
        try {
          await video.play();
        } catch {
          // Ignore remaining autoplay failures.
        }
      });
      return;
    }

    video.pause();
  }, [hasError, isActive, registerVideo]);

  const handleRetry = useCallback(() => {
    setHasError(false);
    setAttempt((value) => value + 1);
  }, []);

  if (hasError) {
    return <VideoErrorFallback onRetry={handleRetry} />;
  }

  return (
    <div className="relative flex size-full items-center justify-center overflow-hidden bg-black">
      <AmbientBackdrop posterUrl={poster} />
      <video
        className="relative z-local size-full object-contain"
        key={attempt}
        loop
        onError={() => {
          setHasError(true);
          onSettled?.();
        }}
        onLoadedData={onSettled}
        playsInline
        poster={poster}
        preload={isActive ? "auto" : "metadata"}
        ref={videoRef}
        src={uri}
      />
    </div>
  );
};

const LivepeerFullBleed = ({
  src,
  posterUri,
  isActive
}: {
  src: Src[];
  posterUri?: string;
  isActive: boolean;
}) => {
  const session = useOptionalReelsVideoSession();
  const registerVideo = session?.registerVideo;
  const containerRef = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const poster = posterUri
    ? imageKit(posterUri, TRANSFORMS.ATTACHMENT)
    : undefined;

  useEffect(() => {
    if (!isActive || !registerVideo) {
      return;
    }

    const findVideo = () =>
      containerRef.current?.querySelector("video") ?? null;

    let video = findVideo();
    registerVideo(video);

    const observer = new MutationObserver(() => {
      const nextVideo = findVideo();

      if (nextVideo !== video) {
        video = nextVideo;
        registerVideo(video);
      }
    });

    if (containerRef.current) {
      observer.observe(containerRef.current, {
        childList: true,
        subtree: true
      });
    }

    return () => {
      observer.disconnect();
      registerVideo(null);
    };
  }, [attempt, isActive, registerVideo, src]);

  const handleRetry = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  if (!isActive) {
    return (
      <div className="relative flex size-full items-center justify-center overflow-hidden bg-black">
        <AmbientBackdrop posterUrl={poster} />
        {poster ? (
          <img
            alt=""
            className="relative z-local size-full object-contain"
            decoding="async"
            src={poster}
          />
        ) : (
          <div aria-hidden className="size-full bg-black" />
        )}
      </div>
    );
  }

  return (
    <div
      className="relative size-full overflow-hidden bg-black"
      key={attempt}
      ref={containerRef}
    >
      <AmbientBackdrop posterUrl={poster} />
      <Player.Root
        aspectRatio={null}
        autoPlay
        playbackId={getLivepeerPlaybackId(src)}
        src={src}
        storage={null}
        volume={getPreferredPlaybackVolume()}
      >
        <Player.Container className="relative z-local size-full max-h-full min-h-0 max-w-full overflow-hidden bg-transparent">
          <Player.Video
            className="size-full object-contain"
            loop
            poster={poster}
          />
          <Player.LoadingIndicator asChild>
            <div className="absolute inset-0 z-local flex items-center justify-center bg-black/25">
              <Spinner className="text-white" size="md" />
            </div>
          </Player.LoadingIndicator>
          <Player.ErrorIndicator asChild matcher="all">
            <div className="absolute inset-0 z-local">
              <VideoErrorFallback onRetry={handleRetry} />
            </div>
          </Player.ErrorIndicator>
        </Player.Container>
      </Player.Root>
    </div>
  );
};

const ReelsVideoSlide = ({
  uri,
  posterUri,
  isActive,
  playbackSrc,
  onSettled
}: ReelsVideoSlideProps) => {
  const handedOffSrc = playbackSrc?.length ? playbackSrc : null;
  const shouldResolveLivepeer =
    !handedOffSrc && (isActive || !isDirectVideoUrl(uri));
  const livepeerSrc = useLazyLivepeerSrc(shouldResolveLivepeer ? uri : null);
  const resolvedSrc = handedOffSrc ?? livepeerSrc;

  // A poster is the same frame the open shell already painted, so the slide can
  // be revealed once that frame is decodable. Without one, wait for the video.
  useEffect(() => {
    if (!isActive || !posterUri || !onSettled) {
      return;
    }

    let isCancelled = false;
    const settle = () => {
      if (isCancelled) {
        return;
      }

      onSettled();
    };

    const poster = new window.Image();
    const handleSettle = () => {
      window.requestAnimationFrame(settle);
    };

    poster.onload = handleSettle;
    poster.onerror = handleSettle;
    poster.src = imageKit(posterUri, TRANSFORMS.ATTACHMENT);

    if (poster.complete && poster.naturalWidth > 0) {
      handleSettle();
    }

    return () => {
      isCancelled = true;
      poster.onload = null;
      poster.onerror = null;
    };
  }, [isActive, onSettled, posterUri]);

  if (isDirectVideoUrl(uri) && !resolvedSrc?.length) {
    return (
      <DirectVideo
        isActive={isActive}
        onSettled={isActive ? onSettled : undefined}
        posterUri={posterUri}
        uri={uri}
      />
    );
  }

  if (!resolvedSrc?.length) {
    if (!isActive) {
      return <div aria-hidden className="size-full bg-black" />;
    }

    return (
      <div className="flex size-full items-center justify-center bg-black">
        <Spinner className="text-white" size="md" />
      </div>
    );
  }

  return (
    <LivepeerFullBleed
      isActive={isActive}
      posterUri={posterUri}
      src={resolvedSrc}
    />
  );
};

export default memo(ReelsVideoSlide);
