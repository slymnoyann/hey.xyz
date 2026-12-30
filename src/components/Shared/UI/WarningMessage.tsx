import { memo, type ReactNode } from "react";
import cn from "@/helpers/cn";
import { H6 } from "./Typography";

interface WarningMessageProps {
  className?: string;
  message?: ReactNode;
  title?: string;
}

const WarningMessage = ({
  className = "",
  message,
  title
}: WarningMessageProps) => {
  if (!message) {
    return null;
  }

  return (
    <div
      className={cn(
        "space-y-1 rounded-control bg-warning-500/[0.08] px-4 py-3 text-warning-text ring-1 ring-warning-500/15 dark:bg-warning-500/10 dark:ring-warning-500/20",
        className
      )}
    >
      {title ? <H6>{title}</H6> : null}
      <div className="text-sm leading-relaxed">{message}</div>
    </div>
  );
};

export default memo(WarningMessage);
