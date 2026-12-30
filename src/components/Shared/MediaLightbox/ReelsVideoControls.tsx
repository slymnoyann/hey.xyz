import {
  PauseIcon,
  PlayIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon
} from "@heroicons/react/24/solid";
import type { ChangeEvent, PointerEvent } from "react";
import { memo, useCallback, useRef, useState } from "react";
import { useOptionalReelsVideoSession } from "@/components/Shared/MediaLightbox/reelsVideoSession";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_ON_MEDIA_CLASS } from "@/helpers/interactionStyles";
import { useHotkeys } from "@/hooks/useHotkeys";
import { useLocale } from "@/hooks/useLocale";

export type ReelsVideoFeedbackKind =
  | "mute"
  | "pause"
  | "play"
  | "seekBack"
  | "seekForward"
  | "unmute";

const SEEK_STEP_SECONDS = 5;

const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }

  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const volumeSliderClassName = cn(
  "h-8 w-full min-w-0 cursor-pointer appearance-none bg-transparent accent-white",
  "[&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-white/20",
  "[&::-webkit-slider-thumb]:relative [&::-webkit-slider-thumb]:-mt-1 [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white",
  "[&::-moz-range-track]:h-1 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-white/20",
  "[&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white"
);

const transportButtonClassName = cn(
  "relative inline-flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-full md:size-8",
  "transition-colors duration-150 ease-standard hover:bg-white/20 active:scale-95 motion-reduce:active:scale-100",
  FOCUS_RING_ON_MEDIA_CLASS
);

interface ReelsVideoHotkeysProps {
  enabled: boolean;
  hasCarousel?: boolean;
  onFeedback?: (kind: ReelsVideoFeedbackKind) => void;
}

export const ReelsVideoHotkeys = ({
  enabled,
  hasCarousel = false,
  onFeedback
}: ReelsVideoHotkeysProps) => {
  const session = useOptionalReelsVideoSession();
  const isEnabled = enabled && Boolean(session?.hasVideo);

  const handleTogglePlay = useCallback(
    (event: KeyboardEvent) => {
      event.preventDefault();
      hapticSelection();
      const willPlay = !session?.isPlaying;
      session?.togglePlay();
      onFeedback?.(willPlay ? "play" : "pause");
    },
    [onFeedback, session]
  );

  const handleToggleMute = useCallback(
    (event: KeyboardEvent) => {
      event.preventDefault();
      hapticSelection();
      const willUnmute = Boolean(session?.isMuted);
      session?.toggleMute();
      onFeedback?.(willUnmute ? "unmute" : "mute");
    },
    [onFeedback, session]
  );

  const handleSeekBack = useCallback(
    (event: KeyboardEvent) => {
      event.preventDefault();
      hapticSelection();
      session?.seekBy(-SEEK_STEP_SECONDS);
      onFeedback?.("seekBack");
    },
    [onFeedback, session]
  );

  const handleSeekForward = useCallback(
    (event: KeyboardEvent) => {
      event.preventDefault();
      hapticSelection();
      session?.seekBy(SEEK_STEP_SECONDS);
      onFeedback?.("seekForward");
    },
    [onFeedback, session]
  );

  useHotkeys("space", handleTogglePlay, { enabled: isEnabled });
  useHotkeys("k", handleTogglePlay, { enabled: isEnabled });
  useHotkeys("m", handleToggleMute, { enabled: isEnabled });
  useHotkeys("j", handleSeekBack, { enabled: isEnabled });
  useHotkeys("l", handleSeekForward, { enabled: isEnabled });
  useHotkeys("arrowleft", handleSeekBack, {
    enabled: isEnabled && !hasCarousel
  });
  useHotkeys("arrowright", handleSeekForward, {
    enabled: isEnabled && !hasCarousel
  });

  return null;
};

/** 2px progress hairline shown along the stage bottom edge while chrome is hidden. */
export const ReelsVideoMinimalProgress = ({
  isActive
}: {
  isActive: boolean;
}) => {
  const session = useOptionalReelsVideoSession();

  if (!session?.hasVideo || !isActive || session.duration <= 0) {
    return null;
  }

  const percent = Math.min(
    100,
    Math.max(0, (session.currentTime / session.duration) * 100)
  );

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 z-local h-0.5 bg-white/10"
    >
      <div
        className="h-full bg-white transition-[width] duration-150 ease-standard"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
};

interface ReelsVideoControlsProps {
  isActive?: boolean;
}

const ReelsVideoControls = ({ isActive = true }: ReelsVideoControlsProps) => {
  const { t } = useLocale();
  const session = useOptionalReelsVideoSession();
  const trackRef = useRef<HTMLDivElement>(null);
  const [previewRatio, setPreviewRatio] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const updatePreviewFromPointer = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const rect = trackRef.current?.getBoundingClientRect();

      if (!rect || rect.width <= 0) {
        return;
      }

      const ratio = Math.min(
        1,
        Math.max(0, (event.clientX - rect.left) / rect.width)
      );
      setPreviewRatio(ratio);
    },
    []
  );

  if (!session?.hasVideo || !isActive) {
    return null;
  }

  const {
    bufferedEnd,
    currentTime,
    duration,
    isMuted,
    isPlaying,
    playbackRate,
    playbackVolume,
    seekTo,
    setPlaybackVolume,
    toggleMute,
    togglePlay
  } = session;
  const progressMax = duration > 0 ? duration : 0;
  const progressValue = duration > 0 ? Math.min(currentTime, duration) : 0;
  const progressPercent =
    progressMax > 0 ? Math.min(100, (progressValue / progressMax) * 100) : 0;
  const bufferedPercent =
    progressMax > 0 ? Math.min(100, (bufferedEnd / progressMax) * 100) : 0;
  const volumePercent = Math.round(playbackVolume * 100);
  const seekValueText =
    duration > 0
      ? `${formatTime(progressValue)} / ${formatTime(duration)}`
      : formatTime(progressValue);

  const handleSeek = (event: ChangeEvent<HTMLInputElement>) => {
    seekTo(Number(event.target.value));
  };

  const handleVolumeChange = (event: ChangeEvent<HTMLInputElement>) => {
    setPlaybackVolume(Number(event.target.value));
  };

  const handleTogglePlay = () => {
    hapticSelection();
    togglePlay();
  };

  const handleToggleMute = () => {
    hapticSelection();
    toggleMute();
  };

  const showPreviewTooltip =
    duration > 0 && (isDragging || previewRatio !== null);
  const tooltipRatio = isDragging
    ? progressPercent / 100
    : (previewRatio ?? progressPercent / 100);
  const tooltipTime = tooltipRatio * duration;

  return (
    <div className="flex h-11 w-full items-center gap-1 text-white md:h-8 md:gap-1.5">
      <button
        aria-label={
          isPlaying ? t("shared.video.pause") : t("shared.video.play")
        }
        className={transportButtonClassName}
        onClick={handleTogglePlay}
        type="button"
      >
        {isPlaying ? (
          <PauseIcon aria-hidden className="size-icon-sm" />
        ) : (
          <PlayIcon aria-hidden className="ml-0.5 size-icon-sm" />
        )}
      </button>

      <span className="shrink-0 text-white/80 text-xs tabular-nums leading-none md:text-sm">
        {formatTime(currentTime)}
        {duration > 0 ? ` / ${formatTime(duration)}` : ""}
      </span>

      {playbackRate !== 1 ? (
        <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 font-semibold text-white/95 text-xs tabular-nums leading-none">
          {playbackRate}×
        </span>
      ) : null}

      <div
        className="group/seek relative flex h-11 min-w-0 flex-1 items-center md:h-8"
        onPointerDown={(event) => {
          setIsDragging(true);
          updatePreviewFromPointer(event);
        }}
        onPointerLeave={() => {
          if (!isDragging) {
            setPreviewRatio(null);
          }
        }}
        onPointerMove={updatePreviewFromPointer}
        onPointerUp={() => {
          setIsDragging(false);
          setPreviewRatio(null);
        }}
        ref={trackRef}
      >
        {showPreviewTooltip ? (
          <span
            aria-hidden
            className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded-control bg-black/85 px-2 py-0.5 font-medium text-white text-xs tabular-nums shadow-elevated ring-1 ring-white/15"
            style={{
              left: `${Math.min(92, Math.max(8, tooltipRatio * 100))}%`
            }}
          >
            {formatTime(tooltipTime)}
          </span>
        ) : null}

        <div
          aria-hidden
          className="pointer-events-none relative h-1 w-full overflow-hidden rounded-full bg-white/20 transition-[height] duration-150 group-hover/seek:h-1.5"
        >
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-white/40"
            style={{ width: `${bufferedPercent}%` }}
          />
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-white"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.6)] transition-transform duration-150",
            isDragging ? "scale-125" : "scale-100 group-hover/seek:scale-115"
          )}
          style={{ left: `${progressPercent}%` }}
        />

        <input
          aria-label={t("common.accessibility.seek")}
          aria-valuetext={seekValueText}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          max={progressMax || 1}
          min={0}
          onChange={handleSeek}
          step={0.05}
          type="range"
          value={progressValue}
        />
      </div>

      <div className="group/vol flex shrink-0 items-center">
        <button
          aria-label={
            isMuted
              ? t("common.accessibility.unmute")
              : t("common.accessibility.mute")
          }
          className={transportButtonClassName}
          onClick={handleToggleMute}
          type="button"
        >
          {isMuted ? (
            <SpeakerXMarkIcon aria-hidden className="size-icon-sm" />
          ) : (
            <SpeakerWaveIcon aria-hidden className="size-icon-sm" />
          )}
        </button>

        <div className="hidden h-8 w-0 items-center overflow-hidden opacity-0 transition-[width,opacity,margin] duration-200 ease-standard group-focus-within/vol:ml-1 group-focus-within/vol:w-20 group-focus-within/vol:opacity-100 group-hover/vol:ml-1 group-hover/vol:w-20 group-hover/vol:opacity-100 md:flex">
          <input
            aria-label={t("common.accessibility.volume")}
            aria-valuetext={`${volumePercent}%`}
            className={volumeSliderClassName}
            max={1}
            min={0}
            onChange={handleVolumeChange}
            step={0.01}
            type="range"
            value={playbackVolume}
          />
        </div>
      </div>
    </div>
  );
};

export default memo(ReelsVideoControls);
