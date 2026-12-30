import type { ReactNode } from "react";
import { memo, useRef } from "react";
import ScrollLinkedStickyHeader from "@/components/Shared/ScrollLinkedStickyHeader";
import CardHeader from "@/components/Shared/UI/CardHeader";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import cn from "@/helpers/cn";
import useIsMobileViewport from "@/hooks/useIsMobileViewport";

interface MobileScrollLinkedPageHeaderProps {
  body?: ReactNode;
  endSlot?: ReactNode;
  flatTop?: boolean;
  hideDivider?: boolean;
  hideTitle?: boolean;
  icon?: ReactNode;
  onTitleClick?: () => void;
  resetKey?: string;
  solidStickyBackground?: boolean;
  title: ReactNode;
  titleAs?: "h1" | "h2" | "h5";
  titleClassName?: string;
  titleClickAriaLabel?: string;
  /** Renders in the title row on the right (search field, etc.). */
  titleEnd?: ReactNode;
  trailing?: ReactNode;
}

/**
 * One page-header title metric across every destination. Before this, Bridge
 * rendered 18/600 (it passed `titleAs="h1"`) while profile, notifications,
 * stocks and premium each carried their own 15/600 override, so the same slot
 * changed size as you moved between screens.
 */
export const PAGE_HEADER_TITLE_CLASS =
  "font-semibold text-lg text-text-primary leading-tight tracking-tight";

const MobileScrollLinkedPageHeader = ({
  body,
  endSlot,
  flatTop = false,
  hideDivider = false,
  hideTitle = false,
  icon,
  onTitleClick,
  resetKey,
  solidStickyBackground = false,
  title,
  titleAs,
  titleClassName,
  titleClickAriaLabel,
  titleEnd,
  trailing
}: MobileScrollLinkedPageHeaderProps) => {
  const activeScrollContainerRef = useActiveScrollContainerRef();
  const fallbackScrollRef = useRef<HTMLElement | null>(null);
  const scrollRef = activeScrollContainerRef ?? fallbackScrollRef;
  const isMobileViewport = useIsMobileViewport();
  const scrollLinkedEnabled =
    isMobileViewport && activeScrollContainerRef != null;

  return (
    <ScrollLinkedStickyHeader
      resetKey={resetKey}
      scrollLinkedEnabled={scrollLinkedEnabled}
      scrollRef={scrollRef}
      solidBackground={solidStickyBackground}
    >
      <div className="relative">
        <CardHeader
          body={body}
          contentClassName={
            // A field in the title's place keeps the margins of the page under it.
            hideTitle && titleEnd
              ? "mx-4 sm:mx-5"
              : titleEnd
                ? "mr-3"
                : endSlot
                  ? "mr-14"
                  : undefined
          }
          embeddedInScrollLinkedHeader
          end={titleEnd}
          flatTop={flatTop}
          hideDivider={hideDivider}
          hideTitle={hideTitle}
          icon={icon}
          onTitleClick={onTitleClick}
          sticky
          title={title}
          titleAs={titleAs}
          titleClassName={cn(PAGE_HEADER_TITLE_CLASS, titleClassName)}
          titleClickAriaLabel={titleClickAriaLabel}
        />
        {endSlot ? (
          <div
            className={cn(
              "pointer-events-none absolute inset-y-0 right-2 flex items-center",
              "max-lg:right-2"
            )}
          >
            <div className="pointer-events-auto">{endSlot}</div>
          </div>
        ) : null}
      </div>
      {trailing}
    </ScrollLinkedStickyHeader>
  );
};

export default memo(MobileScrollLinkedPageHeader);
