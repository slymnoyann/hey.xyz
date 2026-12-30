import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import {
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { prefersReducedMotion } from "@/helpers/navigation/sharedElementMorph";

/** A few pixels of rest are not worth an arrow. */
const EDGE_PX = 8;
/** An arrow turns nearly a whole view, so that one card stays as a hold. */
const TURN = 0.8;

interface ScrollRowProps {
  children: ReactNode;
  /** The row's own spacing: gap, and where it begins and ends. */
  className: string;
}

const Arrow = ({
  isForward,
  isShown,
  onClick
}: {
  isForward: boolean;
  isShown: boolean;
  onClick: () => void;
}) => {
  const Icon = isForward ? ChevronRightIcon : ChevronLeftIcon;

  return (
    <button
      // Only a mouse needs it: the keyboard goes from card to card, and a screen
      // reader reads them all.
      aria-hidden
      className={cn(
        "absolute top-1/2 z-local hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border-subtle bg-surface-raised text-text-primary shadow-elevated md:flex",
        "transition-[background-color,opacity,scale] duration-150 ease-standard hover:bg-surface-hover active:scale-95 motion-reduce:active:scale-100",
        isForward ? "right-2" : "left-2",
        !isShown && "pointer-events-none scale-75 opacity-0"
      )}
      onClick={onClick}
      tabIndex={-1}
      type="button"
    >
      <Icon className="size-icon-lg" />
    </button>
  );
};

/** Cards side by side to leaf through, with arrows for a mouse. */
const ScrollRow = ({ children, className }: ScrollRowProps) => {
  const rowRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ hasNext: false, hasPrevious: false });

  useLayoutEffect(() => {
    const row = rowRef.current;

    if (!row) {
      return;
    }

    const update = () => {
      const hasPrevious = row.scrollLeft > EDGE_PX;
      const hasNext =
        row.scrollWidth - row.clientWidth - row.scrollLeft > EDGE_PX;

      setEdges((current) =>
        current.hasNext === hasNext && current.hasPrevious === hasPrevious
          ? current
          : { hasNext, hasPrevious }
      );
    };

    // Reports once on observe, after the frame's own layout.
    const observer = new ResizeObserver(update);
    observer.observe(row);

    for (const card of row.children) {
      observer.observe(card);
    }

    row.addEventListener("scroll", update, { passive: true });

    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, [children]);

  const turn = useCallback((direction: -1 | 1) => {
    const row = rowRef.current;

    if (!row) {
      return;
    }

    hapticSelection();
    row.scrollBy({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      left: row.clientWidth * TURN * direction
    });
  }, []);

  return (
    <div className="relative">
      <ul
        className={cn(
          // Vertical panning has to stay allowed: with `pan-x` alone the browser
          // swallows a vertical drag that starts on the row, which reads as the
          // page freezing for a whole screen height. Proximity snap keeps the
          // horizontal paging without mandatory snap arbitration on touch.
          "no-scrollbar scroll-fade-x m-0 flex snap-x snap-proximity list-none overflow-x-auto overscroll-x-contain [touch-action:pan-x_pan-y]",
          className
        )}
        // Leafing through them is not a swipe to the next tab.
        data-suppress-home-feed-swipe=""
        ref={rowRef}
      >
        {children}
      </ul>
      <Arrow
        isForward={false}
        isShown={edges.hasPrevious}
        onClick={() => turn(-1)}
      />
      <Arrow isForward isShown={edges.hasNext} onClick={() => turn(1)} />
    </div>
  );
};

export default ScrollRow;
