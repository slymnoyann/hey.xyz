import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { type ReactNode, useEffect, useRef, useState } from "react";
import cn from "@/helpers/cn";

const FADE_CLASS = {
  both: "[mask-image:linear-gradient(to_right,transparent,#000_2rem,#000_calc(100%-2rem),transparent)]",
  end: "[mask-image:linear-gradient(to_right,#000_calc(100%-2rem),transparent)]",
  none: "",
  start: "[mask-image:linear-gradient(to_right,transparent,#000_2rem)]"
} as const;

const ARROW_CLASS =
  "absolute inset-y-0 z-local hidden w-8 cursor-pointer items-center justify-center text-text-secondary transition-colors hover:text-text-primary pointer-fine:flex";

/**
 * Date, counts and source on one line. When they do not fit, the line scrolls
 * sideways: a fade marks the hidden side, and a mouse gets an arrow. The arrows
 * are mouse-only: touch swipes, and keyboard focus scrolls by itself.
 */
const PostMetaRow = ({ children }: { children: ReactNode }) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ end: false, start: false });

  useEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) {
      return;
    }

    const update = () => {
      const start = scroller.scrollLeft > 1;
      const end =
        scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1;

      setEdges((current) =>
        current.start === start && current.end === end
          ? current
          : { end, start }
      );
    };

    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    observer.observe(content);
    scroller.addEventListener("scroll", update, { passive: true });

    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", update);
    };
  }, []);

  const scrollPage = (direction: -1 | 1) => {
    const scroller = scrollerRef.current;
    scroller?.scrollBy({ left: direction * scroller.clientWidth * 0.7 });
  };

  const fade = edges.start
    ? edges.end
      ? "both"
      : "start"
    : edges.end
      ? "end"
      : "none";

  return (
    <div className="relative mt-1 -mr-5 md:mr-0">
      <div
        className={cn(
          "no-scrollbar overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth motion-reduce:scroll-auto",
          FADE_CLASS[fade]
        )}
        ref={scrollerRef}
      >
        <div
          className="flex min-h-9 w-max items-center gap-x-3 whitespace-nowrap pr-5 text-text-secondary text-xs leading-none md:pr-0"
          ref={contentRef}
        >
          {children}
        </div>
      </div>
      {edges.start ? (
        <button
          aria-hidden
          className={cn(ARROW_CLASS, "left-0 -ml-3")}
          onClick={() => scrollPage(-1)}
          tabIndex={-1}
          type="button"
        >
          <ChevronLeftIcon className="size-icon-sm" />
        </button>
      ) : null}
      {edges.end ? (
        <button
          aria-hidden
          className={cn(ARROW_CLASS, "right-0 -mr-3")}
          onClick={() => scrollPage(1)}
          tabIndex={-1}
          type="button"
        >
          <ChevronRightIcon className="size-icon-sm" />
        </button>
      ) : null}
    </div>
  );
};

export default PostMetaRow;
