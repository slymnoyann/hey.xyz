import type { ReactNode } from "react";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";

/** One way to pass a picture on: a round button with its name under it. */
const ShareAction = ({
  children,
  isDisabled = false,
  isPrimary = false,
  label,
  onClick
}: {
  children: ReactNode;
  isDisabled?: boolean;
  isPrimary?: boolean;
  label: string;
  onClick: () => void;
}) => (
  <button
    className={cn(
      "group flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-control py-1.5 text-center font-medium text-text-secondary text-xs transition-opacity duration-150 ease-standard disabled:opacity-50",
      FOCUS_RING_CLASS
    )}
    disabled={isDisabled}
    onClick={() => {
      hapticSelection();
      onClick();
    }}
    type="button"
  >
    <span
      className={cn(
        "flex size-12 items-center justify-center rounded-full transition-[background-color,transform] duration-150 ease-standard group-active:scale-95 motion-reduce:group-active:scale-100",
        isPrimary
          ? "bg-brand-600 text-white group-hover:bg-brand-700"
          : "bg-surface-inset text-text-primary group-hover:bg-fill-control dark:bg-fill-control dark:group-hover:bg-border-strong"
      )}
    >
      {children}
    </span>
    {label}
  </button>
);

export default ShareAction;
