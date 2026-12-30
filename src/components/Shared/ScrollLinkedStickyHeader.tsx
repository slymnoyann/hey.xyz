import type { ReactNode, RefObject } from "react";
import { useCallback, useState } from "react";
import cn from "@/helpers/cn";
import {
  SURFACE_STICKY_CLASS,
  SURFACE_STICKY_SOLID_CLASS
} from "@/helpers/surfaceLayers";
import useMainColumnScrollRaf from "@/hooks/useMainColumnScrollRaf";
import useScrollLinkedHeaderOffset from "@/hooks/useScrollLinkedHeaderOffset";

const HEADER_GLASS_SCROLL_THRESHOLD_PX = 8;

interface ScrollLinkedStickyHeaderProps {
  children: ReactNode;
  className?: string;
  resetKey?: string;
  scrollLinkedEnabled?: boolean;
  scrollRef: RefObject<HTMLElement | null>;
  solidBackground?: boolean;
}

const ScrollLinkedStickyHeader = ({
  children,
  className,
  resetKey,
  scrollLinkedEnabled = false,
  scrollRef,
  solidBackground = false
}: ScrollLinkedStickyHeaderProps) => {
  const { headerRef, isBorderHidden, isFullyHidden } =
    useScrollLinkedHeaderOffset(scrollRef, resetKey, scrollLinkedEnabled);
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false);
  const useSolidSurface = scrollLinkedEnabled || solidBackground;

  const syncHeaderGlass = useCallback((scrollTop: number): void => {
    const nextIsScrolled = scrollTop > HEADER_GLASS_SCROLL_THRESHOLD_PX;

    setIsHeaderScrolled((prev) =>
      prev === nextIsScrolled ? prev : nextIsScrolled
    );
  }, []);

  useMainColumnScrollRaf(scrollRef, syncHeaderGlass);

  const showDesktopGlass = !scrollLinkedEnabled && isHeaderScrolled;

  return (
    <div
      className={cn(
        "sticky top-0 isolate z-sticky border-border-default border-b",

        "transition-[background-color,box-shadow,border-color] duration-200 ease-standard",
        "max-md:transition-none",
        useSolidSurface ? SURFACE_STICKY_SOLID_CLASS : SURFACE_STICKY_CLASS,
        (showDesktopGlass || useSolidSurface) &&
          isHeaderScrolled &&
          "shadow-sticky",
        scrollLinkedEnabled && isBorderHidden && "max-md:border-b-transparent",
        scrollLinkedEnabled &&
          isFullyHidden &&
          "pointer-events-none max-md:shadow-none",
        className
      )}
      data-sticky-feed-bar
      ref={headerRef}
    >
      {children}
    </div>
  );
};

export default ScrollLinkedStickyHeader;
