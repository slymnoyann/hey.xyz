export const POLL_CARD_FRAME_CLASS =
  "rounded-card bg-surface-raised p-3 ring-1 ring-border-default";

export const POLL_OPTION_EDGE_CLASS = "border-border-default bg-surface-inset";

export const POLL_OPTION_HOVER_CLASS =
  "transition-colors duration-150 ease-standard hover:bg-surface-hover";

export const POLL_OPTION_SELECTED_CLASS = "border-brand-600";

export const POLL_CARD_SKELETON_CLASS =
  "min-h-[10.5rem] w-full rounded-card bg-surface-raised ring-1 ring-border-default";

export interface PollCardPost {
  feed?: { address?: null | string } | null;
  id: string;
}
