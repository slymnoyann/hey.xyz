import cn from "@/helpers/cn";
import { formatCountBadge } from "@/helpers/formatCountBadge";

interface NotificationIndicatorBadgeProps {
  count: number;
  showDotOnly?: boolean;
  className?: string;
}

/** iOS badge knockout: 2pt of the chrome behind the icon, never a black halo. */
const BADGE_KNOCKOUT_CLASS = "ring-2 ring-white dark:ring-surface-canvas";

const NotificationIndicatorBadge = ({
  count,
  showDotOnly = false,
  className
}: NotificationIndicatorBadgeProps) => {
  const isOpen = count > 0;
  const label = formatCountBadge(count, 9);
  const isWide = label.length > 1;

  return (
    <span
      aria-hidden
      className={cn("t-badge", className)}
      data-open={isOpen ? "true" : "false"}
    >
      {showDotOnly ? (
        <span
          className={cn(
            "t-badge-dot rounded-full bg-brand-600",
            "size-2 md:size-2.5",
            BADGE_KNOCKOUT_CLASS
          )}
        />
      ) : (
        <span
          className={cn(
            "t-badge-count t-badge-dot inline-flex items-center justify-center rounded-full bg-brand-600 font-bold text-white text-xs tabular-nums leading-none",
            isWide
              ? "h-4 min-w-4 px-1 md:h-4.5 md:min-w-4.5 md:px-1.5"
              : "size-4 md:size-4.5",
            BADGE_KNOCKOUT_CLASS
          )}
        >
          {isOpen ? label : ""}
        </span>
      )}
    </span>
  );
};

export default NotificationIndicatorBadge;
