import { type ReactNode, useEffect, useRef, useState } from "react";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";

interface NearScreenProps {
  children: ReactNode;
  /** Holds the place until then; the same height, so nothing moves. */
  fallback: ReactNode;
  /** Shared by every copy: once shown, the next one does not wait. */
  id: string;
}

/** About one phone screen. */
const LEAD_PX = 900;

const shownIds = new Set<string>();

/**
 * Mounts a row, and with it the row's code and requests, when the reader is a
 * screen away from it. Feed rows are built three screens ahead, so that a card
 * five screens down sent its requests along with the first posts.
 */
const NearScreen = ({ children, fallback, id }: NearScreenProps) => {
  const [isNear, setIsNear] = useState(() => shownIds.has(id));
  const placeRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useActiveScrollContainerRef();

  useEffect(() => {
    const place = placeRef.current;

    if (isNear || !place) {
      return;
    }

    const show = (): void => {
      shownIds.add(id);
      setIsNear(true);
    };

    if (typeof IntersectionObserver === "undefined") {
      show();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          show();
        }
      },
      {
        root: scrollContainerRef?.current ?? null,
        rootMargin: `${LEAD_PX}px 0px`
      }
    );
    observer.observe(place);

    return () => observer.disconnect();
  }, [id, isNear, scrollContainerRef]);

  return isNear ? children : <div ref={placeRef}>{fallback}</div>;
};

export default NearScreen;
