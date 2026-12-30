import {
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import cn from "@/helpers/cn";
import { hapticPress } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { motionMs } from "@/helpers/motion";
import { prefersReducedMotion } from "@/helpers/navigation/sharedElementMorph";
import {
  drawStockLine,
  STOCK_LINE_VIEW,
  type StockPriceLine,
  type StockPriceSpot
} from "@/helpers/stockPriceLine";
import "@/components/Shared/MoneySheet/money.css";

/** Heights read off a line; enough that no bend is lost at any width we draw. */
const SAMPLES = 180;
/** One arrow key press, as a share of the line. */
const KEY_STEP = 1 / 60;

const sample = (line: StockPriceLine): number[] =>
  Array.from(
    { length: SAMPLES + 1 },
    (_, index) => line.spotAt(index / SAMPLES).y
  );

interface StockPriceChartProps {
  /** The plot's height. */
  className?: string;
  /** The moment under the finger, printed at the top of its line. */
  cursorLabel?: string;
  /** Names the high and the low on the line, where there is room for it. */
  hasExtremes?: boolean;
  /** The market is open: today's end of the line breathes. */
  isLive: boolean;
  /** Not prices yet, only a shape to start from: nothing to read off it. */
  isSketch: boolean;
  /** Another range is on its way; this one steps back until it is here. */
  isUpdating: boolean;
  /** What the line shows, for a reader who cannot see it. */
  label: string;
  line: StockPriceLine;
  /** The price under the finger, or null once it lets go. */
  onRead: (spot: StockPriceSpot | null) => void;
  /** Prints a price beside the high and the low. */
  printPrice: (value: number) => string;
  /** The reading as a sentence, for assistive tech. */
  readAloud: (spot: StockPriceSpot) => string;
  reading: StockPriceSpot | null;
  tone: "down" | "flat" | "up";
}

/**
 * The stock page's chart: one line, its high and its low.
 *
 * A new range does not replace the line, it bends the old one into the new one,
 * so the eye keeps its place. A finger, the pointer or the arrow keys read the
 * price at any moment; the part after it fades until they let go.
 */
const StockPriceChart = ({
  className = "h-48 sm:h-60",
  cursorLabel,
  hasExtremes = true,
  isLive,
  isSketch,
  isUpdating,
  label,
  line,
  onRead,
  printPrice,
  readAloud,
  reading,
  tone
}: StockPriceChartProps) => {
  const fillId = `stock-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const areaRef = useRef<SVGPathElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const traceRef = useRef<SVGPathElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  const shown = useRef<number[] | null>(null);
  const [isMorphing, setIsMorphing] = useState(false);

  useLayoutEffect(() => {
    const target = sample(line);
    const from = shown.current;

    const draw = (heights: number[]) => {
      const { area, path } = drawStockLine(heights);
      shown.current = heights;
      areaRef.current?.setAttribute("d", area);
      lineRef.current?.setAttribute("d", path);
      traceRef.current?.setAttribute("d", path);

      if (endRef.current) {
        endRef.current.style.top = `${heights[SAMPLES] * 100}%`;
      }
    };

    if (!from || prefersReducedMotion()) {
      draw(target);
      return;
    }

    const startedAt = performance.now();
    const durationMs = motionMs("slow") * 1.5;
    let frame = 0;
    setIsMorphing(true);

    const step = (now: number) => {
      const share = Math.min(1, (now - startedAt) / durationMs);
      const eased = 1 - (1 - share) ** 3;
      draw(
        target.map(
          (height, index) => from[index] + (height - from[index]) * eased
        )
      );

      if (share < 1) {
        frame = requestAnimationFrame(step);
      } else {
        setIsMorphing(false);
      }
    };

    frame = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frame);
  }, [line]);

  const read = (progress: number, isTouch = false) => {
    const next = line.nearestTo(progress);

    if (next.timeMs !== reading?.timeMs) {
      if (isTouch) {
        hapticPress();
      }

      onRead(next);
    }
  };

  const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();

    if (box.width > 0) {
      read(
        (event.clientX - box.left) / box.width,
        event.pointerType === "touch"
      );
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = reading?.x ?? 1;
    const target = {
      ArrowLeft: at - KEY_STEP,
      ArrowRight: at + KEY_STEP,
      End: 1,
      Home: 0
    }[event.key];

    if (event.key === "Escape" && reading) {
      onRead(null);
    } else if (target !== undefined) {
      event.preventDefault();
      read(target);
    }
  };

  const release = () => onRead(null);
  const spot = reading ?? line.last;

  return (
    <div
      aria-busy={isSketch || undefined}
      aria-disabled={isSketch || undefined}
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(spot.x * 100)}
      aria-valuetext={isSketch ? label : readAloud(spot)}
      className={cn(
        "relative cursor-crosshair touch-pan-y select-none rounded-control transition-[color,opacity] duration-300 ease-standard",
        className,
        tone === "up"
          ? "text-success-text"
          : tone === "down"
            ? "text-danger-text"
            : "text-text-secondary",
        isSketch && "pointer-events-none",
        (isUpdating || isSketch) && "money-wait",
        FOCUS_RING_CLASS
      )}
      onBlur={release}
      onKeyDown={handleKeyDown}
      onPointerCancel={release}
      onPointerDown={handlePointer}
      onPointerLeave={release}
      onPointerMove={handlePointer}
      role="slider"
      tabIndex={isSketch ? -1 : 0}
    >
      <svg
        aria-hidden="true"
        className={cn(
          "absolute inset-0 size-full transition-opacity duration-150 ease-standard",
          reading ? "opacity-30" : "opacity-0"
        )}
        preserveAspectRatio="none"
        viewBox={`0 0 ${STOCK_LINE_VIEW.width} ${STOCK_LINE_VIEW.height}`}
      >
        <path
          fill="none"
          ref={traceRef}
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {/* Where the period began: above it is a gain, below it a loss. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 border-border-strong border-t border-dashed transition-[top,opacity] duration-300 ease-standard",
          isSketch ? "opacity-0" : "opacity-60"
        )}
        style={{ top: `${line.first.y * 100}%` }}
      />
      <div
        className="stock-line-in absolute inset-0"
        style={
          reading
            ? { clipPath: `inset(-12px ${(1 - reading.x) * 100}% -12px 0)` }
            : undefined
        }
      >
        <svg
          aria-hidden="true"
          className="size-full overflow-visible"
          preserveAspectRatio="none"
          viewBox={`0 0 ${STOCK_LINE_VIEW.width} ${STOCK_LINE_VIEW.height}`}
        >
          <defs>
            <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path fill={`url(#${fillId})`} ref={areaRef} />
          <path
            fill="none"
            ref={lineRef}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      {[
        { isHigh: true, mark: line.high },
        { isHigh: false, mark: line.low }
      ].map(({ isHigh, mark }) => (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute whitespace-nowrap font-medium text-text-tertiary text-xs tabular-nums transition-opacity duration-200 ease-standard",
            (!hasExtremes ||
              isSketch ||
              reading ||
              isMorphing ||
              line.high.value === line.low.value) &&
              "opacity-0"
          )}
          key={isHigh ? "high" : "low"}
          style={{
            left: `${mark.x * 100}%`,
            top: `${mark.y * 100}%`,
            transform: `translate(-${mark.x * 100}%, ${isHigh ? "calc(-100% - 5px)" : "7px"})`
          }}
        >
          {printPrice(mark.value)}
        </span>
      ))}

      <span
        aria-hidden
        className={cn(
          "absolute right-0 size-0 transition-opacity duration-300 ease-standard",
          (reading || isSketch) && "opacity-0"
        )}
        ref={endRef}
      >
        {isLive ? (
          <span className="stock-dot-pulse absolute -inset-1.5 rounded-full bg-current" />
        ) : null}
        <span className="absolute -inset-1.5 rounded-full bg-current ring-[3px] ring-surface-raised" />
      </span>

      {reading ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-px bg-border-strong"
          style={{ left: `${reading.x * 100}%` }}
        >
          {cursorLabel ? (
            // Leans back from whichever edge it is near.
            <span
              className="absolute bottom-full left-0 mb-0.5 whitespace-nowrap font-medium text-text-secondary text-xs tabular-nums"
              style={{ transform: `translateX(-${reading.x * 100}%)` }}
            >
              {cursorLabel}
            </span>
          ) : null}
          <span
            className="absolute left-0 size-0 text-text-primary"
            style={{ top: `${reading.y * 100}%` }}
          >
            <span className="absolute -inset-1.5 rounded-full bg-current ring-[3px] ring-surface-raised" />
          </span>
        </span>
      ) : null}
    </div>
  );
};

export default StockPriceChart;
