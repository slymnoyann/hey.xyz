import {
  Children,
  cloneElement,
  type FocusEvent,
  type HTMLAttributes,
  isValidElement,
  type MouseEvent,
  memo,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import cn from "@/helpers/cn";

interface TooltipProps {
  children: ReactNode;
  className?: string;
  collapsedOnly?: boolean;
  content: ReactNode;
  placement?: "bottom" | "left" | "right" | "top";
  withDelay?: boolean;
}

interface TipAnchor {
  left: number;
  top: number;
}

const COLLAPSED_RAIL_QUERY =
  "(max-width: 959px), (min-width: 1108px) and (max-width: 1279px)";
const HOVER_DELAY_MS = 180;

const toNativeTitle = (content: ReactNode): string | undefined => {
  if (typeof content === "string" || typeof content === "number") {
    return String(content);
  }

  return undefined;
};

const hasExistingTitle = (node: ReactNode): boolean => {
  if (
    !isValidElement(node) ||
    node.props == null ||
    typeof node.props !== "object"
  ) {
    return false;
  }

  return "title" in node.props && Boolean(node.props.title);
};

const RailHoverTip = ({
  anchor,
  label
}: {
  anchor: TipAnchor;
  label: string;
}) => {
  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <span
      className="pointer-events-none fixed z-menu -translate-y-1/2 whitespace-nowrap rounded-control bg-surface-float-dropdown/95 px-3 py-1.5 font-medium text-text-primary text-xs shadow-elevated ring-1 ring-border-default backdrop-blur-md"
      role="tooltip"
      style={{ left: anchor.left, top: anchor.top }}
    >
      {label}
    </span>,
    document.body
  );
};

const Tooltip = ({
  children,
  className = "",
  collapsedOnly = false,
  content
}: TooltipProps) => {
  const title = toNativeTitle(content);
  const [anchor, setAnchor] = useState<TipAnchor | null>(null);
  const hoverTimerRef = useRef<number | null>(null);

  const clearHoverTimer = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!anchor) {
      return;
    }

    const dismiss = () => setAnchor(null);
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        dismiss();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", dismiss);
    window.addEventListener("scroll", dismiss, true);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
  }, [anchor]);

  useEffect(() => clearHoverTimer, []);

  const showTipFor = (element: HTMLElement) => {
    if (!collapsedOnly || !title) {
      return;
    }

    if (!window.matchMedia(COLLAPSED_RAIL_QUERY).matches) {
      return;
    }

    const rect = element.getBoundingClientRect();
    setAnchor({ left: rect.right + 10, top: rect.top + rect.height / 2 });
  };

  const handleMouseEnter = (event: MouseEvent<HTMLElement>) => {
    clearHoverTimer();
    const target = event.currentTarget;
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = null;
      showTipFor(target);
    }, HOVER_DELAY_MS);
  };

  // Keyboard users get the same label the mouse does (icon-only rail).
  const handleFocus = (event: FocusEvent<HTMLElement>) => {
    if (
      event.target instanceof HTMLElement &&
      event.target.matches(":focus-visible")
    ) {
      clearHoverTimer();
      showTipFor(event.currentTarget);
    }
  };

  const handleDismiss = () => {
    clearHoverTimer();
    setAnchor(null);
  };

  const tip =
    anchor && title ? <RailHoverTip anchor={anchor} label={title} /> : null;

  if (className || collapsedOnly) {
    return (
      <div
        className={cn("inline-flex items-center", className)}
        onBlur={handleDismiss}
        onClick={handleDismiss}
        onFocus={handleFocus}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleDismiss}
        onPointerDown={handleDismiss}
        title={collapsedOnly ? undefined : title}
      >
        {children}
        {tip}
      </div>
    );
  }

  const child = Children.count(children) === 1 ? Children.only(children) : null;

  if (title && isValidElement(child) && !hasExistingTitle(child)) {
    return cloneElement(child as ReactElement<HTMLAttributes<HTMLElement>>, {
      title
    });
  }

  return children;
};

export default memo(Tooltip);
