import { LockClosedIcon, NoSymbolIcon } from "@heroicons/react/24/outline";
import {
  ArrowsPointingInIcon,
  ArrowsPointingOutIcon,
  PauseIcon,
  PlayIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon
} from "@heroicons/react/24/solid";
import type { Src } from "@livepeer/react";
import * as Player from "@livepeer/react/player";
import {
  type MouseEvent,
  memo,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState
} from "react";
import Spinner from "@/components/Shared/UI/Spinner";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import imageKit from "@/helpers/imageKit";
import { FOCUS_RING_ON_MEDIA_CLASS } from "@/helpers/interactionStyles";
import { getLivepeerPlaybackId } from "@/helpers/livepeerPlaybackId";
import {
  type ActivateVideoPayload,
  captureMediaLightboxOrigin
} from "@/helpers/mediaLightbox/reelsOpenTransition";
import {
  hasUserMediaGesture,
  onUserMediaGesture
} from "@/helpers/userMediaGesture";
import { resolveVideoPosterTransform } from "@/helpers/videoPosterTransform";
import { useLocale } from "@/hooks/useLocale";
import {
  getPreferredPlaybackVolume,
  MIN_AUDIBLE_VOLUME,
  useVideoPlaybackPreferencesStore,
  videoPlaybackPreferencesStore
} from "@/store/persisted/useVideoPlaybackPreferencesStore";

const PlayerLoading = () => (
  <div className="absolute inset-0 z-sticky flex flex-col items-center justify-center bg-black/50">
    <Spinner size="md" />
  </div>
);

const mediaControlButtonClassName = cn(
  "inline-flex size-9 shrink-0 touch-manipulation items-center justify-center rounded-full text-white md:size-10",
  "transition-colors duration-150 ease-standard hover:bg-white/20 active:scale-95 motion-reduce:active:scale-100",
  FOCUS_RING_ON_MEDIA_CLASS
);

const mediaScrubberClassName =
  "relative flex h-6 w-full cursor-pointer items-center px-1";

const mediaTrackClassName = "relative h-1 grow rounded-full bg-white/20";

const mediaThumbClassName =
  "block size-3 rounded-full bg-white outline-hidden focus-visible:ring-2 focus-visible:ring-white";

interface PlayerErrorProps {
  matcher: Player.ErrorIndicatorProps["matcher"];
  icon: ReactNode;
  title: string;
}

const PlayerError = ({ matcher, icon, title }: PlayerErrorProps) => {
  return (
    <Player.ErrorIndicator
      className="absolute inset-0 flex flex-col items-center justify-center bg-black"
      matcher={matcher}
    >
      <div className="flex flex-col items-center space-y-2 text-sm text-white">
        {icon}
        <b>{title}</b>
      </div>
    </Player.ErrorIndicator>
  );
};

interface VolumePreferenceSyncProps {
  /** Only the active feed player may write mute/volume back into the shared store. */
  isActive: boolean;
  /** Autoplay must stay silent until a user gesture or Chrome blocks Web Audio. */
  mediaUnlocked: boolean;
}

/** Keeps Livepeer volume in sync with the app-wide preference store. */
const VolumePreferenceSync = ({
  isActive,
  mediaUnlocked
}: VolumePreferenceSyncProps) => {
  const { store } = Player.useMediaContext("VolumePreferenceSync", undefined);
  const livepeerVolume = Player.useStore(store, (state) => state.volume);
  const preferredVolume = useVideoPlaybackPreferencesStore().volume;
  const preferredMuted = useVideoPlaybackPreferencesStore().isMuted;
  const applyingFromStoreRef = useRef(false);
  const hasSyncedFromStoreRef = useRef(false);

  // Shared preference → this player (new videos pick up the last unmuted level)
  useEffect(() => {
    const target = !mediaUnlocked || preferredMuted ? 0 : preferredVolume;
    const current = store.getState().volume;

    if (Math.abs(current - target) < 0.001) {
      hasSyncedFromStoreRef.current = true;
      return;
    }

    applyingFromStoreRef.current = true;
    hasSyncedFromStoreRef.current = true;
    store.getState().__controlsFunctions.requestVolume(target);
  }, [mediaUnlocked, preferredMuted, preferredVolume, store]);

  // Active player → shared preference (never let inactive/zero starters remute globally)
  useEffect(() => {
    if (!isActive || !mediaUnlocked || !hasSyncedFromStoreRef.current) {
      return;
    }

    if (applyingFromStoreRef.current) {
      applyingFromStoreRef.current = false;
      return;
    }

    const preference = videoPlaybackPreferencesStore.getState();

    if (livepeerVolume < MIN_AUDIBLE_VOLUME) {
      if (!preference.isMuted) {
        preference.setMuted(true);
      }
      return;
    }

    if (
      preference.isMuted ||
      Math.abs(livepeerVolume - preference.volume) >= 0.001
    ) {
      preference.setVolume(livepeerVolume);
    }
  }, [isActive, livepeerVolume, mediaUnlocked]);

  return null;
};

interface VideoProps {
  src: Src[] | null;
  poster?: string;
  aspectWidth?: number;
  aspectHeight?: number;
  autoPlay?: boolean;
  /** When false, pause the underlying media element without unmounting. */
  isActive?: boolean;
  /** Optional activate handler (e.g. open reels). Controls stay interactive above this. */
  onActivate?: (payload?: ActivateVideoPayload) => void;
  /** Play/pause on this surface; onActivate is expand-only. */
  playInline?: boolean;
}

const Video = ({
  src,
  poster,
  aspectWidth = 16,
  aspectHeight = 9,
  autoPlay = false,
  isActive = true,
  onActivate,
  playInline = false
}: VideoProps) => {
  const { t } = useLocale();
  const containerRef = useRef<HTMLDivElement>(null);
  const openedFromPointerRef = useRef(false);
  const initialVolume = getPreferredPlaybackVolume();
  const [mediaUnlocked, setMediaUnlocked] = useState(hasUserMediaGesture);
  const livepeerPlaybackId = getLivepeerPlaybackId(src);
  const [posterUrl] = useState(() =>
    poster ? imageKit(poster, resolveVideoPosterTransform()) : undefined
  );
  const autoplayVolume = mediaUnlocked ? initialVolume : 0;

  useEffect(() => onUserMediaGesture(() => setMediaUnlocked(true)), []);

  useEffect(() => {
    const root = containerRef.current;

    if (!root) {
      return;
    }

    const pauseVideo = () => {
      root.querySelector("video")?.pause();
    };

    // Inactive feed cards must stay paused even if Livepeer remounts the media node.
    if (!isActive) {
      pauseVideo();
      const observer = new MutationObserver(pauseVideo);
      observer.observe(root, { childList: true, subtree: true });
      return () => observer.disconnect();
    }

    // When this card becomes the active feed player, start once. Do not keep
    // calling play() on every controls mutation — that fights user pause.
    let hasAttemptedPlay = false;

    const tryInitialPlay = () => {
      const video = root.querySelector("video");

      if (!video || hasAttemptedPlay) {
        return;
      }

      hasAttemptedPlay = true;

      if (!hasUserMediaGesture() && !video.muted) {
        video.muted = true;
      }

      // Element-only mute fallback for autoplay policy — do not touch the shared store.
      void video.play().catch(async () => {
        if (!video.muted) {
          video.muted = true;
          try {
            await video.play();
          } catch {
            // User can tap play.
          }
        }
      });
    };

    tryInitialPlay();

    const observer = new MutationObserver(tryInitialPlay);
    observer.observe(root, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [isActive, src]);

  if (!src?.length) {
    return null;
  }

  const activateReels = (fromPointer: boolean) => {
    if (!onActivate) {
      return;
    }

    if (!fromPointer && openedFromPointerRef.current) {
      openedFromPointerRef.current = false;
      return;
    }

    if (fromPointer) {
      openedFromPointerRef.current = true;
    }

    hapticSelection();
    const video = containerRef.current?.querySelector("video");
    const posterUrl = poster
      ? imageKit(poster, TRANSFORMS.ATTACHMENT_FEED)
      : poster;
    onActivate({
      currentTime: video?.currentTime ?? 0,
      origin: captureMediaLightboxOrigin(containerRef.current, posterUrl)
    });
  };

  const handleSurfaceClick = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (onActivate && !playInline) {
      activateReels(false);
      return;
    }

    hapticSelection();
    const video = containerRef.current?.querySelector("video");

    if (!video) {
      return;
    }

    if (video.paused) {
      void video.play().catch(() => {
        // Autoplay policy — user can retry from the control chrome.
      });
      return;
    }

    video.pause();
  };

  const handleControlsClick = (
    event: MouseEvent<HTMLDivElement> | PointerEvent<HTMLDivElement>
  ) => {
    // Keep the post card from navigating; leave play/pause to Livepeer / chrome.
    event.stopPropagation();
  };

  return (
    <div
      className="group/video relative w-full overflow-hidden rounded-[inherit] bg-black"
      ref={containerRef}
      style={{ aspectRatio: `${aspectWidth} / ${aspectHeight}` }}
    >
      <Player.Root
        aspectRatio={null}
        autoPlay={autoPlay && isActive}
        playbackId={livepeerPlaybackId}
        preload="metadata"
        src={src}
        storage={null}
        volume={autoplayVolume}
      >
        <VolumePreferenceSync
          isActive={isActive}
          mediaUnlocked={mediaUnlocked}
        />
        <Player.Container className="relative size-full overflow-hidden rounded-[inherit] bg-black">
          <Player.Video className="size-full" poster={posterUrl} />
          <button
            aria-hidden={Boolean(onActivate && !playInline) || undefined}
            aria-label={
              onActivate && !playInline ? undefined : t("shared.video.play")
            }
            className="absolute inset-0 z-raised cursor-pointer bg-transparent"
            onClick={handleSurfaceClick}
            tabIndex={onActivate && !playInline ? -1 : undefined}
            type="button"
          />
          <Player.PlayingIndicator
            className="pointer-events-none absolute inset-0 z-local flex items-center justify-center transition-opacity duration-150 ease-standard [@media(hover:hover)]:group-focus-within/video:opacity-0 [@media(hover:hover)]:group-hover/video:opacity-0"
            matcher={false}
          >
            {onActivate && !playInline ? (
              <span
                aria-hidden
                className="relative z-local flex size-12 items-center justify-center rounded-full bg-black/50 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.22)] backdrop-blur-md md:size-14"
              >
                <PlayIcon className="ml-0.5 size-icon-xl text-white md:size-icon-2xl" />
              </span>
            ) : (
              <Player.PlayPauseTrigger
                aria-label={t("shared.video.play")}
                className={cn(
                  "pointer-events-auto relative z-local flex size-12 items-center justify-center rounded-full md:size-14",
                  "bg-black/50 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.22)] backdrop-blur-md",
                  "active:scale-95 motion-reduce:active:scale-100",
                  FOCUS_RING_ON_MEDIA_CLASS
                )}
                onClick={() => {
                  hapticSelection();
                }}
              >
                <PlayIcon className="ml-0.5 size-icon-xl text-white md:size-icon-2xl" />
              </Player.PlayPauseTrigger>
            )}
          </Player.PlayingIndicator>
          <Player.LoadingIndicator>
            <PlayerLoading />
          </Player.LoadingIndicator>
          <PlayerError
            icon={<NoSymbolIcon className="size-icon-3xl" />}
            matcher="offline"
            title={t("shared.video.streamOffline")}
          />
          <PlayerError
            icon={<LockClosedIcon className="size-icon-3xl" />}
            matcher="access-control"
            title={t("shared.video.streamPrivate")}
          />
          <Player.Controls
            autoHide={2500}
            className={cn(
              "relative z-sticky flex flex-col justify-end transition-opacity duration-200 ease-standard",
              !playInline &&
                "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/video:opacity-100 [@media(hover:hover)]:group-hover/video:opacity-100"
            )}
            onClick={handleControlsClick}
            onPointerDown={handleControlsClick}
          >
            <div className="bg-gradient-to-t from-black/60 via-black/25 to-transparent px-1.5 pt-5 pb-1 md:px-2 md:pb-1.5">
              <Player.Seek
                aria-label={t("common.accessibility.seek")}
                className={mediaScrubberClassName}
              >
                <Player.Track className={mediaTrackClassName}>
                  <Player.SeekBuffer className="absolute h-full rounded-full bg-white/40" />
                  <Player.Range className="absolute h-full rounded-full bg-white" />
                </Player.Track>
                <Player.Thumb className={mediaThumbClassName} />
              </Player.Seek>
              <div className="flex min-h-9 items-center">
                <Player.PlayPauseTrigger
                  aria-label={t("shared.video.play")}
                  className={mediaControlButtonClassName}
                  onClick={() => {
                    hapticSelection();
                  }}
                >
                  <Player.PlayingIndicator asChild matcher={false}>
                    <PlayIcon className="ml-0.5 size-icon-md" />
                  </Player.PlayingIndicator>
                  <Player.PlayingIndicator asChild>
                    <PauseIcon className="size-icon-md" />
                  </Player.PlayingIndicator>
                </Player.PlayPauseTrigger>
                <Player.LiveIndicator className="flex items-center gap-1.5 px-1">
                  <span className="size-1.5 rounded-full bg-danger-500" />
                  <b className="text-white text-xs tracking-wide">
                    {t("shared.video.live")}
                  </b>
                </Player.LiveIndicator>
                <Player.LiveIndicator
                  className="px-1 text-white/90 text-xs tabular-nums leading-none"
                  matcher={false}
                >
                  <Player.Time />
                </Player.LiveIndicator>
                <span className="min-w-0 flex-1" />
                <div className="group/vol flex items-center">
                  <Player.MuteTrigger
                    aria-label={t("common.accessibility.mute")}
                    className={mediaControlButtonClassName}
                    onClick={() => {
                      hapticSelection();
                    }}
                  >
                    <Player.VolumeIndicator asChild matcher={false}>
                      <SpeakerXMarkIcon className="size-icon-md" />
                    </Player.VolumeIndicator>
                    <Player.VolumeIndicator asChild matcher={true}>
                      <SpeakerWaveIcon className="size-icon-md" />
                    </Player.VolumeIndicator>
                  </Player.MuteTrigger>
                  <Player.Volume className="relative hidden h-9 w-0 cursor-pointer items-center overflow-hidden opacity-0 transition-[width,opacity] duration-150 ease-standard md:flex md:group-hover/vol:w-20 md:group-hover/vol:pr-1.5 md:group-hover/vol:opacity-100 md:group-focus-within/vol:w-20 md:group-focus-within/vol:pr-1.5 md:group-focus-within/vol:opacity-100">
                    <Player.Track className={mediaTrackClassName}>
                      <Player.Range className="absolute h-full rounded-full bg-white" />
                    </Player.Track>
                    <Player.Thumb className={mediaThumbClassName} />
                  </Player.Volume>
                </div>
                {onActivate ? (
                  <button
                    aria-label={t("common.reels.open")}
                    className={mediaControlButtonClassName}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      activateReels(false);
                    }}
                    onPointerDown={(event) => {
                      if (event.button !== 0) {
                        return;
                      }

                      event.preventDefault();
                      event.stopPropagation();
                      activateReels(true);
                    }}
                    type="button"
                  >
                    <ArrowsPointingOutIcon className="size-icon-md" />
                  </button>
                ) : (
                  <Player.FullscreenTrigger
                    className={mediaControlButtonClassName}
                    onClick={() => {
                      hapticSelection();
                    }}
                  >
                    <Player.FullscreenIndicator asChild>
                      <ArrowsPointingInIcon className="size-icon-md" />
                    </Player.FullscreenIndicator>
                    <Player.FullscreenIndicator asChild matcher={false}>
                      <ArrowsPointingOutIcon className="size-icon-md" />
                    </Player.FullscreenIndicator>
                  </Player.FullscreenTrigger>
                )}
              </div>
            </div>
          </Player.Controls>
        </Player.Container>
      </Player.Root>
    </div>
  );
};

export default memo(Video);
