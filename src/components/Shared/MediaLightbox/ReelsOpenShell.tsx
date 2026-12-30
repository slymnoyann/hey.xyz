import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { REELS_SCRIM_CLASS } from "@/components/Shared/MediaLightbox/reelsChromeControls";
import cn from "@/helpers/cn";
import {
  getReelsOpenMediaFrame,
  getReelsOpenTargetRadius,
  REELS_OPEN_DURATION_MS,
  REELS_OPEN_EASING
} from "@/helpers/mediaLightbox/reelsOpenTransition";
import { prefersReducedMotion } from "@/helpers/prefersReducedMotion";
import { useMediaLightboxStore } from "@/store/non-persisted/useMediaLightboxStore";

// Safety net for slides that never report a first paint (broken poster, a
// player that mounts late). The shell must never trap the user behind a poster.
const SHELL_FALLBACK_HIDE_MS = 2000;
// Covers the rare case where `Animation.finished` never settles.
const SHELL_SETTLE_SLACK_MS = 80;

const ReelsOpenShell = () => {
  const isOpen = useMediaLightboxStore().isOpen;
  const openOrigin = useMediaLightboxStore().openOrigin;
  const isContentReady = useMediaLightboxStore().isContentReady;
  const isOpenShellSettled = useMediaLightboxStore().isOpenShellSettled;
  const markOpenShellSettled = useMediaLightboxStore().markOpenShellSettled;
  const backdropRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const [hasHandedOff, setHasHandedOff] = useState(false);
  const [forceHide, setForceHide] = useState(false);

  useLayoutEffect(() => {
    if (!isOpen) {
      return;
    }

    const origin = openOrigin;
    const media = mediaRef.current;
    const backdrop = backdropRef.current;

    if (!origin || prefersReducedMotion() || !media) {
      markOpenShellSettled();
      return;
    }

    const frame = getReelsOpenMediaFrame(origin);

    const mediaAnimation = media.animate(
      [
        {
          borderRadius: origin.borderRadius,
          transform: frame.fromTransform
        },
        {
          borderRadius: getReelsOpenTargetRadius(),
          transform: "none"
        }
      ],
      {
        duration: REELS_OPEN_DURATION_MS,
        easing: REELS_OPEN_EASING,
        fill: "forwards"
      }
    );

    backdrop?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: REELS_OPEN_DURATION_MS,
      easing: REELS_OPEN_EASING,
      fill: "forwards"
    });

    let isCancelled = false;
    let timeoutId = 0;

    const settle = () => {
      if (isCancelled) {
        return;
      }

      window.clearTimeout(timeoutId);
      markOpenShellSettled();
    };

    mediaAnimation.finished.then(settle, settle);
    timeoutId = window.setTimeout(
      settle,
      REELS_OPEN_DURATION_MS + SHELL_SETTLE_SLACK_MS
    );

    return () => {
      isCancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [isOpen, markOpenShellSettled, openOrigin]);

  useEffect(() => {
    if (!isOpen) {
      setForceHide(false);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setForceHide(true);
    }, SHELL_FALLBACK_HIDE_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isOpen]);

  // The real slide is revealed as soon as the morph settles, but the poster
  // only steps aside after the slide painted a frame. Waiting one animation
  // frame keeps the swap invisible instead of flashing an empty overlay.
  useEffect(() => {
    if (!isOpen || !isOpenShellSettled || !isContentReady) {
      setHasHandedOff(false);
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      setHasHandedOff(true);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isContentReady, isOpen, isOpenShellSettled]);

  if (!isOpen || forceHide || hasHandedOff) {
    return null;
  }

  const origin = openOrigin;
  const posterUrl = origin?.posterUrl;
  const reducedMotion = prefersReducedMotion();
  const frame =
    origin && !reducedMotion ? getReelsOpenMediaFrame(origin) : null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-overlay-raised overflow-hidden"
    >
      <div
        className={cn(
          "absolute inset-0",
          REELS_SCRIM_CLASS,
          !isOpenShellSettled && "pointer-events-auto"
        )}
        ref={backdropRef}
        style={reducedMotion || !origin ? undefined : { opacity: 0 }}
      />
      {frame ? (
        <div
          className="absolute overflow-hidden bg-black will-change-transform"
          ref={mediaRef}
          style={{
            borderRadius: origin?.borderRadius,
            height: frame.height,
            left: frame.left,
            top: frame.top,
            transform: frame.fromTransform,
            transformOrigin: "top left",
            width: frame.width
          }}
        >
          {posterUrl ? (
            <img
              alt=""
              className="size-full object-contain"
              decoding="sync"
              src={posterUrl}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export default memo(ReelsOpenShell);
