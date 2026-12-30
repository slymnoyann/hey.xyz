import type { ReactNode } from "react";
import { memo } from "react";
import { STICKY_COLUMN_HEADER_ROW_CLASS } from "@/components/Shared/layoutShell";
import cn from "@/helpers/cn";
import {
  SURFACE_STICKY_AFTER_CLASS,
  SURFACE_STICKY_CLASS,
  SURFACE_STICKY_SOLID_CLASS
} from "@/helpers/surfaceLayers";
import { H2, H5 } from "./Typography";

/** One line of text, 23px; the invisible layer fills the 44px header row. */
const TITLE_BUTTON_CLASS =
  "relative w-full min-w-0 cursor-pointer text-left transition-opacity after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] hover:opacity-80";

interface CardHeaderProps {
  body?: ReactNode;
  className?: string;
  contentClassName?: string;
  embeddedInScrollLinkedHeader?: boolean;
  /** Sits to the right of the title in the same row. */
  end?: ReactNode;
  /** Hide the visible title so `end` can fill the row. */
  hideTitle?: boolean;
  icon?: ReactNode;
  flatTop?: boolean;
  hideDivider?: boolean;
  onTitleClick?: () => void;
  pageSticky?: boolean;
  solidStickyBackground?: boolean;
  sticky?: boolean;
  title: ReactNode;
  titleAs?: "h1" | "h2" | "h5";
  titleClassName?: string;
  titleClickAriaLabel?: string;
}

const CardHeader = ({
  body,
  className,
  contentClassName,
  embeddedInScrollLinkedHeader = false,
  end,
  icon,
  hideDivider = false,
  hideTitle = false,
  onTitleClick,
  pageSticky = false,
  solidStickyBackground = false,
  sticky = false,
  title,
  titleAs = "h5",
  titleClassName,
  titleClickAriaLabel
}: CardHeaderProps) => {
  const titleContent =
    typeof title === "string" ? (
      <span className="min-w-0 truncate">{title}</span>
    ) : (
      title
    );

  const titleHeadingClassName =
    "descender-safe inline-flex min-w-0 max-w-full items-start gap-x-1";
  const titleVisualClassName = cn(
    titleHeadingClassName,
    titleAs === "h1" && "text-2xl",
    titleAs === "h2" && "text-lg",
    titleClassName
  );

  const titleButton = onTitleClick ? (
    <button
      aria-label={titleClickAriaLabel}
      className="min-w-0 cursor-pointer text-left transition-opacity hover:opacity-80"
      onClick={onTitleClick}
      type="button"
    >
      {titleContent}
    </button>
  ) : (
    titleContent
  );

  const titleNode =
    titleAs === "h1" ? (
      onTitleClick ? (
        <h1 className="min-w-0">
          <button
            aria-label={titleClickAriaLabel}
            className={TITLE_BUTTON_CLASS}
            onClick={onTitleClick}
            type="button"
          >
            <span
              className={cn(
                titleVisualClassName,
                "font-semibold tracking-tight"
              )}
            >
              {titleContent}
            </span>
          </button>
        </h1>
      ) : (
        <h1
          className={cn(titleVisualClassName, "font-semibold tracking-tight")}
        >
          {titleContent}
        </h1>
      )
    ) : titleAs === "h2" ? (
      <H2 as="h2" className={titleVisualClassName}>
        {titleButton}
      </H2>
    ) : onTitleClick ? (
      <button
        aria-label={titleClickAriaLabel}
        className={TITLE_BUTTON_CLASS}
        onClick={onTitleClick}
        type="button"
      >
        <H5 as="span" className={titleVisualClassName}>
          {titleContent}
        </H5>
      </button>
    ) : (
      <H5 className={titleVisualClassName}>{titleContent}</H5>
    );

  const content = (
    <div
      className={cn(
        "mr-5 ml-5",
        contentClassName,
        sticky
          ? cn(
              "flex h-full",
              body ? "flex-col justify-center space-y-2" : "items-center"
            )
          : cn("space-y-2 py-3.5", icon ? "max-md:py-0.5" : null)
      )}
    >
      {hideTitle ? (
        <div className="sr-only">
          {titleAs === "h1" ? (
            <h1>{typeof title === "string" ? title : titleContent}</h1>
          ) : titleAs === "h2" ? (
            <H2 as="h2">{typeof title === "string" ? title : titleContent}</H2>
          ) : (
            <H5>{typeof title === "string" ? title : titleContent}</H5>
          )}
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 items-center gap-x-2 sm:gap-x-3">
        {icon ? icon : null}
        {hideTitle ? null : <div className="min-w-0 flex-1">{titleNode}</div>}
        {end ? (
          <div
            className={cn("min-w-0", hideTitle ? "w-full flex-1" : "shrink-0")}
          >
            {end}
          </div>
        ) : null}
      </div>
      {body ? <p>{body}</p> : null}
    </div>
  );

  if (!sticky) {
    return (
      <>
        {content}
        {hideDivider ? null : <div className="divider" />}
      </>
    );
  }

  if (embeddedInScrollLinkedHeader) {
    return (
      <div className={cn(STICKY_COLUMN_HEADER_ROW_CLASS, className)}>
        {content}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "translate-z-0 sticky top-0 isolate border-border-default border-b",
        solidStickyBackground
          ? SURFACE_STICKY_SOLID_CLASS
          : SURFACE_STICKY_CLASS,
        pageSticky
          ? solidStickyBackground
            ? "z-rail"
            : "z-sticky"
          : "z-local",
        "max-md:top-[calc(env(safe-area-inset-top,0px)+2.5rem)]",
        pageSticky && !solidStickyBackground ? "shadow-sticky" : null,
        solidStickyBackground &&
          pageSticky &&
          cn(
            "after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:z-local after:h-px",
            SURFACE_STICKY_AFTER_CLASS
          ),
        pageSticky ? "border-b" : "md:rounded-t-control"
      )}
      {...(pageSticky ? { "data-sticky-feed-bar": true } : {})}
    >
      {content}
    </div>
  );
};

export default memo(CardHeader);
