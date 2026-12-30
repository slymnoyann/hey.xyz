import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import Spinner from "@/components/Shared/UI/Spinner";
import { useLocale } from "@/hooks/useLocale";

const PTR_GAP_MAX_PX = 72;
const PTR_REFRESHING_MIN_PX = 48;

interface PullToRefreshIndicatorProps {
  pullDistance: number;
  isRefreshing: boolean;
}

const PullToRefreshSlotContext =
  createContext<RefObject<HTMLDivElement | null> | null>(null);

interface PullToRefreshSlotProps {
  children: ReactNode;
}

const PullToRefreshSlot = ({ children }: PullToRefreshSlotProps) => {
  const slotRef = useRef<HTMLDivElement | null>(null);

  return (
    <PullToRefreshSlotContext.Provider value={slotRef}>
      <div className="md:hidden" ref={slotRef} />
      {children}
    </PullToRefreshSlotContext.Provider>
  );
};

const PullToRefreshIndicator = ({
  pullDistance,
  isRefreshing
}: PullToRefreshIndicatorProps) => {
  const { t } = useLocale();
  const slotRef = useContext(PullToRefreshSlotContext);
  const [host, setHost] = useState<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    setHost(slotRef?.current ?? null);
  }, [slotRef]);

  const isOpen = pullDistance > 0 || isRefreshing;
  // While the finger pulls, the gap follows it frame by frame. When it closes
  // (released short of the threshold, or the refresh finished) it used to
  // vanish in one frame and snap the feed up by up to 72px; it now eases shut.
  const [isClosing, setIsClosing] = useState(false);
  const wasOpenRef = useRef(false);

  useLayoutEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      setIsClosing(false);
      return;
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      setIsClosing(true);
    }
  }, [isOpen]);

  if (!isOpen && !isClosing) {
    return null;
  }

  const isFollowingFinger = pullDistance > 0 && !isRefreshing;
  const gapPx = isOpen
    ? Math.min(
        Math.max(pullDistance, isRefreshing ? PTR_REFRESHING_MIN_PX : 0),
        PTR_GAP_MAX_PX
      )
    : 0;

  const node = (
    <div
      aria-hidden
      className="pointer-events-none flex justify-center overflow-hidden motion-reduce:transition-none md:hidden"
      onTransitionEnd={(event) => {
        if (event.propertyName === "height" && !isOpen) {
          setIsClosing(false);
        }
      }}
      style={{
        height: gapPx,
        transition: isFollowingFinger
          ? "none"
          : "height var(--motion-duration-base) var(--motion-ease)"
      }}
    >
      <span
        className="mt-2 flex items-center gap-2 rounded-full bg-surface-chrome px-3 py-1.5 text-text-secondary text-xs shadow"
        style={{
          opacity: isRefreshing ? 1 : Math.min(1, pullDistance / 28)
        }}
      >
        <Spinner className={isRefreshing ? "" : "opacity-50"} size="xs" />
        {isRefreshing
          ? t("home.pullToRefresh.refreshing")
          : t("home.pullToRefresh.pull")}
      </span>
    </div>
  );

  if (slotRef && !host) {
    return null;
  }

  if (host) {
    return createPortal(node, host);
  }

  return node;
};

export { PullToRefreshSlot };
export default PullToRefreshIndicator;
