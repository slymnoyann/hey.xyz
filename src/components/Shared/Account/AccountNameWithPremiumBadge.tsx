import { memo, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import DeferredPremiumBadge from "@/components/Premium/DeferredPremiumBadge";
import cn from "@/helpers/cn";

interface AccountNameWithPremiumBadgeProps {
  address: string | undefined | null;
  align?: "start" | "center" | "end";
  badgeSize?: "sm" | "lg";
  className?: string;
  /** When false, skip the tier read so it does not compete with the cover. */
  enablePremium?: boolean;
  name: ReactNode;
  nameClassName?: string;
  /** Fade the last 16px instead of an ellipsis, only when the name does not fit. */
  nameOverflow?: "fade" | "truncate";
}

const wrapperAlignClassName = {
  center: "items-center",
  end: "items-end",
  start: "items-start"
} as const;

const badgeAlignClassName = {
  center: "self-center",
  end: "self-end",
  start: "self-start"
} as const;

/**
 * An account's display name. Always bold, on every surface: names of people and
 * communities share one weight across the site, so callers pass only a size.
 */
const AccountNameWithPremiumBadge = ({
  address,
  align = "end",
  badgeSize = "sm",
  className,
  enablePremium = true,
  name,
  nameClassName,
  nameOverflow = "truncate"
}: AccountNameWithPremiumBadgeProps) => {
  const displayName = typeof name === "string" ? name.trim() : name;
  const nameRef = useRef<HTMLSpanElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useLayoutEffect(() => {
    if (nameOverflow !== "fade") {
      return;
    }

    const element = nameRef.current;

    if (!element) {
      return;
    }

    const measure = () => {
      setIsOverflowing(element.scrollWidth - element.clientWidth > 1);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);

    return () => observer.disconnect();
  }, [displayName, nameOverflow]);

  const fadeClippedName = nameOverflow === "fade" && isOverflowing;

  return (
    <span
      className={cn(
        "inline-flex w-fit min-w-0 max-w-full gap-[0.25em] overflow-visible font-bold tracking-tight",
        wrapperAlignClassName[align],
        className
      )}
    >
      <span
        className={cn(
          "descender-safe w-fit min-w-0 max-w-full whitespace-nowrap",
          nameOverflow === "truncate" && "truncate",
          nameOverflow === "fade" && "overflow-hidden",
          fadeClippedName &&
            "[mask-image:linear-gradient(to_right,#000_calc(100%-16px),transparent)]",
          nameClassName
        )}
        ref={nameRef}
        title={typeof displayName === "string" ? displayName : undefined}
        translate="no"
      >
        {displayName}
      </span>
      {enablePremium ? (
        <DeferredPremiumBadge
          address={address}
          className={cn(
            "relative z-local shrink-0",
            badgeAlignClassName[align]
          )}
          size={badgeSize}
        />
      ) : null}
    </span>
  );
};

export default memo(AccountNameWithPremiumBadge);
