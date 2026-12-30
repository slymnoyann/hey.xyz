import cn from "@/helpers/cn";

export const ICON_TOUCH_TARGET_CLASS = cn(
  "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-none before:absolute before:-inset-1 before:content-[''] focus-visible:bg-surface-hover"
);

/**
 * Layout footprint matches the name line (20px tall) while reserving the hit
 * pad width so the expanded target does not cover PostAccount.
 */
export const HEADER_ACTION_SLOT_CLASS = "relative h-5 w-9 shrink-0 sm:w-11";

/** Full hit pad, centered on the compact slot — keeps PostHeader from growing. */
export const HEADER_ICON_TOUCH_TARGET_CLASS = cn(
  ICON_TOUCH_TARGET_CLASS,
  "absolute top-1/2 right-0 -translate-y-1/2 translate-x-2 sm:translate-x-3"
);

export const TEXT_LINK_TOUCH_TARGET_CLASS = cn(
  "inline-flex min-h-9 items-center px-2 text-sm underline-offset-2 hover:underline sm:min-h-11"
);
