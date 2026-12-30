import cn from "@/helpers/cn";
import { SURFACE_CANVAS_CLASS } from "@/helpers/surfaceLayers";
import {
  getNavRailIconOpticalClass,
  NAV_RAIL_ICON_BOX_CLASS,
  NAV_RAIL_ICON_STROKE_CLASS,
  type NavRailIconKey
} from "./navRailIconOptics";

/**
 * Labeled rail shows in two bands: 960–1107px (when the right sidebar is hidden
 * so the outer gutter isn't wasted) and 1280px+. Compact 200px until 1440px,
 * full 275px from 1440px up. Keep in sync with LAYOUT_NAV_SPACER_CLASS and
 * `@custom-variant nav-*` in `src/styles.css`.
 */
const NAV_RAIL_COLLAPSED_WIDTH_CLASS =
  "nav-collapsed:w-[52px] nav-collapsed:max-w-[52px]";

/** iPadOS sidebar row: 40pt, 14px corners, persistent selected tint. */
const NAV_RAIL_ITEM_SURFACE = cn(
  "nav-collapsed:size-10 nav-collapsed:shrink-0 nav-collapsed:items-center nav-collapsed:justify-center nav-collapsed:rounded-control",
  "nav-collapsed:hover:bg-surface-hover nav-collapsed:focus-visible:bg-surface-hover",
  "nav-collapsed:aria-[current=page]:bg-surface-selected",
  "nav-collapsed:aria-[current=page]:hover:bg-surface-selected"
);

export const NAV_ASIDE = cn(
  "pointer-events-auto z-rail flex h-dvh shrink-0 flex-col items-center self-start overflow-hidden",
  "pt-[max(0.5rem,env(safe-area-inset-top,0px))]",
  SURFACE_CANVAS_CLASS,
  NAV_RAIL_COLLAPSED_WIDTH_CLASS,
  "nav-collapsed:items-stretch nav-collapsed:px-0",
  "nav-expanded:max-w-none nav-expanded:items-stretch nav-expanded:gap-y-0 nav-expanded:overflow-visible",
  "nav-compact:w-[200px] nav-compact:px-2.5 nav-compact:pt-2.5",
  "min-[1440px]:w-[275px] min-[1440px]:px-3 min-[1440px]:pt-3"
);

export const NAV_EXPANDED_ONLY = "hidden nav-expanded:flex";

export const NAV_COLLAPSED_ONLY =
  "flex w-full nav-expanded:hidden items-center justify-center";

/** Full-width slot; collapsed rows center on the rail, expanded rows align start. */
export const NAV_RAIL_SLOT = cn(
  "flex w-full shrink-0 items-center",
  "nav-collapsed:justify-center",
  "nav-expanded:justify-start"
);

/** Fixed icon column; expanded rows reserve room for larger icons + labels. */
export const NAV_ICON_BOX = cn(
  "flex size-6 shrink-0 items-center justify-center",
  NAV_RAIL_ICON_BOX_CLASS
);

export const NAV_STACK = cn(
  "flex min-h-0 w-full flex-1 flex-col items-center gap-0 overflow-y-auto pb-2",
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
  "nav-expanded:items-stretch"
);

export const NAV_ITEM_LINK = cn(
  "group flex shrink-0 items-center overflow-x-clip overflow-y-visible outline-none transition-[background-color,color,transform] duration-150 ease-standard active:scale-[0.98] motion-reduce:active:scale-100",
  NAV_RAIL_ITEM_SURFACE,
  "nav-expanded:size-auto nav-expanded:w-full nav-expanded:max-w-full nav-expanded:justify-start nav-expanded:rounded-control",
  "nav-expanded:hover:bg-surface-hover nav-expanded:focus-visible:bg-surface-hover",
  "nav-expanded:aria-[current=page]:bg-surface-selected",
  "nav-expanded:aria-[current=page]:hover:bg-surface-selected",
  "nav-compact:min-h-10 nav-compact:gap-3.5 nav-compact:px-2.5 nav-compact:py-0.5",
  "min-[1440px]:min-h-10 min-[1440px]:gap-3.5 min-[1440px]:px-3 min-[1440px]:py-1"
);

/**
 * Selected rows take the brand label and weight, not just a background: the
 * tint alone is too quiet to read as "you are here".
 */
export const NAV_ITEM_LABEL = cn(
  "descender-safe hidden min-w-0 overflow-x-clip overflow-y-visible text-ellipsis whitespace-nowrap font-semibold tracking-tight text-text-primary",
  "group-aria-[current=page]:text-brand-700 dark:group-aria-[current=page]:text-brand-400",
  "nav-expanded:inline-flex nav-expanded:items-center",
  "nav-compact:text-sm",
  "min-[1440px]:text-base"
);

export const NAV_LOGO_LINK = cn(
  "flex min-h-10 shrink-0 items-center justify-center outline-none transition-[background-color,transform] duration-150 ease-standard active:scale-95 motion-reduce:active:scale-100",
  NAV_RAIL_ITEM_SURFACE,
  "nav-expanded:w-fit nav-expanded:size-auto nav-expanded:justify-start nav-expanded:self-start nav-expanded:gap-2.5 nav-expanded:rounded-control",
  "nav-expanded:hover:bg-surface-hover nav-expanded:focus-visible:bg-surface-hover",
  "nav-compact:px-2.5 nav-compact:py-1",
  "min-[1440px]:px-3 min-[1440px]:py-1"
);

export const navIconClassName = (
  isActive: boolean,
  iconKey: NavRailIconKey
): string =>
  cn(
    NAV_RAIL_ICON_BOX_CLASS,
    "shrink-0 transition-colors duration-150 ease-standard",
    getNavRailIconOpticalClass(iconKey),
    isActive
      ? "text-brand-700 dark:text-brand-400"
      : cn(
          "text-text-secondary transition-colors duration-200 group-hover:text-text-primary group-focus-visible:text-text-primary",
          NAV_RAIL_ICON_STROKE_CLASS
        )
  );
