import type { ReactNode } from "react";
import cn from "@/helpers/cn";
import stopEventPropagation from "@/helpers/stopEventPropagation";

interface WrapperProps {
  children: ReactNode;
  className?: string;
  zeroPadding?: boolean;
}

/**
 * Nested quote shell: a card inside the row, so it takes the card corner
 * (18px) rather than the panel corner the sidebar and modals use. Written as
 * a plain declared surface instead of `Card variant="panel"` because both
 * radii are custom tokens and tailwind-merge cannot tell them apart — the
 * two classes would ship together and let stylesheet order pick the winner.
 */
const QUOTE_SHELL_CLASS =
  "mt-3 cursor-auto rounded-card border border-border-default bg-surface-raised shadow-none transition-colors duration-150 ease-standard hover:border-border-strong";

const Wrapper = ({
  children,
  className = "",
  zeroPadding = false
}: WrapperProps) => (
  <div
    className={cn(QUOTE_SHELL_CLASS, className, { "p-5": !zeroPadding })}
    onClick={stopEventPropagation}
  >
    {children}
  </div>
);

export default Wrapper;
