/** Shared Aeris geometry for profile header actions (GHO / Follow / menu). */
const profileActionControlClassName =
  "min-h-9 shrink-0 rounded-full text-xs font-semibold sm:min-h-10 sm:text-sm";

/** Invisible vertical hit pad brings 36px phone pills to a 44px tap target. */
export const profileActionPillClassName = `${profileActionControlClassName} relative whitespace-nowrap px-2.5 before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] sm:px-4 sm:before:-inset-y-0.5`;

export const profileActionMenuClassName = `${profileActionControlClassName} relative inline-flex size-9 items-center justify-center before:absolute before:-inset-1 before:content-[''] sm:before:-inset-0.5 border border-border-default text-text-secondary transition-colors duration-150 ease-standard hover:border-border-strong hover:bg-surface-hover focus-visible:bg-surface-hover sm:size-10`;

export const profileOverflowMenuItemClassName =
  "m-1.5 flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control px-3 py-2 text-sm md:min-h-9 md:py-1.5";

/** 22px of text; the pseudo-element brings the tap target to 44px. */
export const profileStatLinkClassName =
  "group relative inline-flex items-baseline gap-1 rounded-control px-0.5 py-0.5 text-sm outline-none transition-opacity after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:opacity-80";
