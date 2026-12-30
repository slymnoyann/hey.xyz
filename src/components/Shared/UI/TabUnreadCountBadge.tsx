import cn from "@/helpers/cn";
import { formatCountBadge } from "@/helpers/formatCountBadge";

interface TabUnreadCountBadgeProps {
  count: number;
  cap?: number;
  className?: string;
  size?: "md" | "sm";
}

const TabUnreadCountBadge = ({
  count,
  cap = 99,
  className,
  size = "md"
}: TabUnreadCountBadgeProps) => {
  if (count <= 0) {
    return null;
  }

  const label = formatCountBadge(count, cap);
  const isWide = label.length > 1;
  const isCompact = size === "sm";

  return (
    <span
      aria-hidden
      className={cn(
        "t-resize inline-flex shrink-0 items-center justify-center rounded-full bg-brand-600 font-semibold text-white tabular-nums leading-none",
        isCompact
          ? cn("text-xs", isWide ? "h-3.5 min-w-3.5 px-1" : "size-3.5")
          : cn(
              "text-sm",
              isWide ? "min-h-[18px] min-w-[18px] px-1" : "size-[18px]"
            ),
        className
      )}
    >
      {label}
    </span>
  );
};

export default TabUnreadCountBadge;
