import cn from "@/helpers/cn";
import { FOCUS_RING_ON_MEDIA_CLASS } from "@/helpers/interactionStyles";

/**
 * The stage stays dark in both themes so photos and video keep their contrast.
 * Light mode uses the heavier veil so the bright feed does not halo through;
 * dark mode stays on the standard modal veil.
 */
export const REELS_SCRIM_CLASS =
  "bg-black/85 backdrop-blur-2xl backdrop-saturate-150 dark:bg-black/70";

/** 44pt circular control over media (HIG minimum tap target). */
export const reelsChromeControlButtonClassName = cn(
  "inline-flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-full bg-black/50 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)] backdrop-blur-md",
  "transition-colors duration-150 ease-standard hover:bg-black/70 active:scale-95 motion-reduce:active:scale-100",
  FOCUS_RING_ON_MEDIA_CLASS
);

export const REELS_CHROME_TOP_INSET_CLASS =
  "top-[max(1rem,env(safe-area-inset-top,0px))]";

export const REELS_CHROME_LEADING_INSET_CLASS =
  "left-[max(1rem,env(safe-area-inset-left,0px))]";

export const REELS_CHROME_TRAILING_INSET_CLASS =
  "right-[max(1rem,env(safe-area-inset-right,0px))]";

/** Sits 16pt left of the 44pt close control on the reel surface. */
export const REELS_CHROME_MENU_INSET_CLASS =
  "right-[max(4.75rem,calc(env(safe-area-inset-right,0px)+3.75rem))]";

export const REELS_TOP_SCRIM_CLASS =
  "pointer-events-none absolute inset-x-0 top-0 z-local h-24 bg-gradient-to-b from-black/65 via-black/25 to-transparent transition-opacity duration-200";

export const REELS_PILL_BADGE_CLASS = cn(
  "inline-flex h-8 items-center gap-1.5 rounded-full bg-black/50 px-3 text-xs font-medium text-white/95 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)] backdrop-blur-md",
  "transition-colors duration-150 ease-standard"
);
