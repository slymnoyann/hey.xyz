import { ChevronRightIcon } from "@heroicons/react/24/outline";
import type { PointerEvent, ReactNode } from "react";
import { Link } from "react-router";
import cn from "@/helpers/cn";

interface GroupedListRowProps {
  "aria-label"?: string;
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
  destructive?: boolean;
  externalHref?: string;
  hideChevron?: boolean;
  href?: string;
  onClick?: () => void;
  onFocus?: () => void;
  onPointerEnter?: (event: PointerEvent<HTMLElement>) => void;
  trailing?: ReactNode;
}

const rowClassName = (destructive: boolean, interactive: boolean) =>
  cn(
    "flex min-h-11 w-full items-center justify-between gap-3 px-5 text-left",
    interactive &&
      "group transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover active:bg-surface-selected",
    destructive ? "font-medium text-danger-text" : "text-text-primary"
  );

const GroupedListRow = ({
  "aria-label": ariaLabelAttribute,
  ariaLabel,
  children,
  className: classNameOverride,
  destructive = false,
  externalHref,
  hideChevron = false,
  href,
  onClick,
  onFocus,
  onPointerEnter,
  trailing
}: GroupedListRowProps) => {
  const resolvedAriaLabel = ariaLabel ?? ariaLabelAttribute;
  const interactive = Boolean(href || externalHref || onClick);
  const content = (
    <>
      <span className="flex min-w-0 flex-1 items-center gap-3">{children}</span>
      {trailing ? (
        <span className="shrink-0 text-text-secondary tabular-nums">
          {trailing}
        </span>
      ) : null}
      {hideChevron || !interactive ? null : (
        <ChevronRightIcon
          aria-hidden
          className="size-icon-sm shrink-0 text-text-secondary transition-transform duration-150 ease-standard group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
        />
      )}
    </>
  );
  const className = cn(
    rowClassName(destructive, interactive),
    classNameOverride
  );

  if (href) {
    return (
      <Link
        aria-label={resolvedAriaLabel}
        className={className}
        onClick={onClick}
        onFocus={onFocus}
        onPointerEnter={onPointerEnter}
        to={href}
      >
        {content}
      </Link>
    );
  }

  if (externalHref) {
    return (
      <a
        aria-label={resolvedAriaLabel}
        className={className}
        href={externalHref}
        onClick={onClick}
        onFocus={onFocus}
        onPointerEnter={onPointerEnter}
        rel="noreferrer noopener"
        target="_blank"
      >
        {content}
      </a>
    );
  }

  if (onClick) {
    return (
      <button
        aria-label={resolvedAriaLabel}
        className={className}
        onClick={onClick}
        onFocus={onFocus}
        onPointerEnter={onPointerEnter}
        type="button"
      >
        {content}
      </button>
    );
  }

  return <div className={className}>{content}</div>;
};

export default GroupedListRow;
