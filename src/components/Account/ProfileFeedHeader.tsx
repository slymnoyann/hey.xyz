import type { ReactNode } from "react";
import { memo, useRef } from "react";
import { STICKY_COLUMN_HEADER_ROW_CLASS } from "@/components/Shared/layoutShell";
import ScrollLinkedStickyHeader from "@/components/Shared/ScrollLinkedStickyHeader";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import { hapticSelection } from "@/helpers/haptics";
import useIsMobileViewport from "@/hooks/useIsMobileViewport";

interface ProfileFeedHeaderProps {
  endSlot?: ReactNode;
  icon: ReactNode;
  onTitleClick?: () => void;
  resetKey?: string;
  subtitle?: ReactNode;
  title: ReactNode;
  titleClickAriaLabel?: string;
}

const ProfileFeedHeader = ({
  endSlot,
  icon,
  onTitleClick,
  resetKey,
  subtitle,
  title,
  titleClickAriaLabel
}: ProfileFeedHeaderProps) => {
  const activeScrollContainerRef = useActiveScrollContainerRef();
  const fallbackScrollRef = useRef<HTMLElement | null>(null);
  const scrollRef = activeScrollContainerRef ?? fallbackScrollRef;
  const isMobileViewport = useIsMobileViewport();
  const scrollLinkedEnabled =
    isMobileViewport && activeScrollContainerRef != null;

  const titleContent = (
    <div className="min-w-0 flex-1">
      {title}
      {subtitle ? (
        <div className="motion-fade-in truncate text-text-secondary text-xs leading-snug">
          {subtitle}
        </div>
      ) : null}
    </div>
  );

  const handleTitleClick = () => {
    hapticSelection();
    onTitleClick?.();
  };

  const titleNode = onTitleClick ? (
    <button
      aria-label={titleClickAriaLabel}
      className="min-h-11 min-w-0 flex-1 cursor-pointer text-left transition-opacity hover:opacity-80"
      onClick={handleTitleClick}
      type="button"
    >
      {titleContent}
    </button>
  ) : (
    titleContent
  );

  return (
    <ScrollLinkedStickyHeader
      className="border-t-0 md:border-x md:border-b"
      resetKey={resetKey}
      scrollLinkedEnabled={scrollLinkedEnabled}
      scrollRef={scrollRef}
      solidBackground
    >
      {/* No inner rule: the sticky header already paints the bottom seam. Two
          stacked hairlines read as a grey band between the header and the cover. */}
      <div className={STICKY_COLUMN_HEADER_ROW_CLASS}>
        <div className="mx-4 flex h-full min-h-11 min-w-0 items-center gap-x-2 sm:mx-5 sm:gap-x-3">
          {icon}
          {titleNode}
          {endSlot}
        </div>
      </div>
    </ScrollLinkedStickyHeader>
  );
};

export default memo(ProfileFeedHeader);
