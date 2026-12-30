import { type CSSProperties, useMemo, useState } from "react";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import getAvatar from "@/helpers/getAvatar";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatStockPercent } from "@/helpers/intl/formatStockPercent";
import {
  collapseDonutSlicesForLabels,
  describeDonutArc,
  donutOthersColor,
  donutPercentTenths,
  layoutDonutArcs,
  type PortfolioDonutSlice,
  placeRingChips
} from "@/helpers/tokenizedStockTrade/portfolioDonut";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import { useAccountStore } from "@/store/persisted/useAccountStore";

type RingSize = "lg" | "md" | "sm";

interface RingFrame {
  avatar: number;
  centerX: number;
  centerY: number;
  chipHeight: number;
  gap: number;
  height: number;
  /** Named chips; also the most one side can hold, so they fit the height. */
  limit?: number;
  mark: number;
  outerRadius: number;
  overlap: number;
  stroke: number;
  width: number;
}

/**
 * `sm` sits in the portfolio card, `md` in the breakdown on a phone, `lg` in
 * the breakdown on a wide screen and in the shared image. Units scale with the
 * box; the chips keep their size.
 */
const FRAMES: Record<RingSize, RingFrame> = {
  lg: {
    avatar: 132,
    centerX: 175,
    centerY: 132,
    chipHeight: 26,
    gap: 6,
    height: 264,
    mark: 18,
    outerRadius: 106,
    overlap: 14,
    stroke: 24,
    width: 350
  },
  md: {
    avatar: 88,
    centerX: 140,
    centerY: 88,
    chipHeight: 22,
    gap: 3,
    height: 176,
    mark: 16,
    outerRadius: 74,
    overlap: 12,
    stroke: 18,
    width: 280
  },
  sm: {
    avatar: 60,
    centerX: 108,
    centerY: 54,
    chipHeight: 20,
    gap: 3,
    height: 108,
    limit: 4,
    mark: 14,
    outerRadius: 50,
    overlap: 9,
    stroke: 12,
    width: 216
  }
};

/** A holding's logo in a ring of its wedge's colour. */
export const StockSliceMark = ({
  foldedCount = 0,
  size,
  slice
}: {
  foldedCount?: number;
  size: number;
  slice: PortfolioDonutSlice;
}) => {
  const [hasIconFailed, setHasIconFailed] = useState(false);
  const letter = spokenCompanyName(slice.name).slice(0, 1).toUpperCase();
  const showIcon = Boolean(slice.iconUrl) && !hasIconFailed;

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-raised font-semibold text-text-primary text-xs",
        // A count can run to three digits; a logo or letter stays a circle.
        !slice.symbol && "px-1"
      )}
      data-shot-letter={showIcon ? letter : undefined}
      data-shot-pill={slice.color}
      style={{
        // The wedge's own colour, so a chip pushed off its wedge can be matched.
        boxShadow: `0 0 0 1.5px ${slice.color}`,
        height: size,
        minWidth: size,
        width: slice.symbol ? size : undefined
      }}
    >
      {showIcon ? (
        <img
          alt=""
          className="size-full object-cover"
          height={size}
          onError={() => setHasIconFailed(true)}
          src={slice.iconUrl ?? ""}
          width={size}
        />
      ) : slice.symbol ? (
        letter
      ) : (
        `+${foldedCount}`
      )}
    </span>
  );
};

/**
 * The portfolio as one ring, each holding's logo and share seated on its own
 * wedge and the owner in the centre. With `onOpen` the ring is a button to the
 * full breakdown.
 */
const StockPortfolioRing = ({
  isShared = false,
  onOpen,
  size = "sm",
  slices
}: {
  /** The shared image prints its figures in English, like its post. */
  isShared?: boolean;
  onOpen?: () => void;
  size?: RingSize;
  slices: PortfolioDonutSlice[];
}) => {
  const { locale: appLocale, t } = useLocale();
  const locale = isShared ? "en" : appLocale;
  const { theme } = useTheme();
  const { currentAccount } = useAccountStore();
  const frame = FRAMES[size];
  const { foldedCount, wedges } = useMemo(() => {
    const labeled = collapseDonutSlicesForLabels(
      slices,
      t("stock.portfolioOthers"),
      donutOthersColor(theme),
      frame.limit
    );
    const fractions = labeled.map((slice) => slice.fraction);
    const tenths = donutPercentTenths(fractions);
    const arcs = layoutDonutArcs(fractions, 2);
    const chips = placeRingChips(
      arcs.map((arc) => arc.midAngle),
      frame
    );

    return {
      foldedCount:
        slices.length - labeled.filter((slice) => slice.symbol).length,
      wedges: labeled.map((slice, index) => ({
        ...slice,
        chip: chips[index],
        d: describeDonutArc(
          frame.centerX,
          frame.centerY,
          frame.outerRadius - frame.stroke / 2,
          arcs[index].startAngle,
          arcs[index].endAngle
        ),
        percent: formatStockPercent((tenths[index] ?? 0) / 10, locale, {
          // The small ring has room for one decimal only below ten percent.
          digits: size === "sm" && slice.fraction >= 0.1 ? 0 : 1,
          minDigits: 0
        })
      }))
    };
  }, [frame, locale, size, slices, t, theme]);

  const ring = (
    <>
      <svg
        aria-hidden="true"
        className="size-full"
        viewBox={`0 0 ${frame.width} ${frame.height}`}
      >
        {wedges.map((slice, index) => (
          <path
            className="stock-arc"
            d={slice.d}
            fill="none"
            key={slice.symbol || slice.name}
            pathLength={1}
            stroke={slice.color}
            strokeWidth={frame.stroke}
            style={{ "--stock-arc": index } as CSSProperties}
          />
        ))}
      </svg>
      {wedges.map((slice, index) => (
        <span
          aria-hidden
          className={cn(
            "stock-chip-in absolute flex -translate-y-1/2 items-center whitespace-nowrap rounded-full bg-surface-inset font-semibold text-text-primary tabular-nums ring-1 ring-border-subtle dark:bg-fill-control",
            size === "lg"
              ? "gap-1.5 pr-2 pl-1 text-sm"
              : "gap-1 pr-1.5 pl-1 text-xs",
            slice.chip.side === "left" && "-translate-x-full",
            slice.chip.side === "center" && "-translate-x-1/2"
          )}
          data-shot-pill=""
          key={`chip-${slice.symbol || slice.name}`}
          style={
            {
              "--stock-arc": index,
              height: frame.chipHeight,
              // On a whole pixel, or its letters and logo come out soft.
              left: `${(Math.round(slice.chip.x) / frame.width) * 100}%`,
              top: `${(Math.round(slice.chip.y) / frame.height) * 100}%`
            } as CSSProperties
          }
        >
          <StockSliceMark
            foldedCount={foldedCount}
            size={frame.mark}
            slice={slice}
          />
          {slice.percent}
        </span>
      ))}
    </>
  );

  return (
    <div
      className="relative mx-auto w-full"
      style={{
        aspectRatio: `${frame.width} / ${frame.height}`,
        maxWidth: frame.width
      }}
    >
      {onOpen ? (
        <button
          aria-label={t("stock.portfolioBreakdownOpen")}
          className={cn(
            "absolute inset-0 cursor-pointer rounded-well",
            FOCUS_RING_CLASS
          )}
          onClick={onOpen}
          type="button"
        >
          {ring}
        </button>
      ) : (
        <div className="absolute inset-0">{ring}</div>
      )}
      <img
        alt=""
        className="pointer-events-none absolute left-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full object-cover"
        height={frame.avatar}
        src={getAvatar(currentAccount, TRANSFORMS.AVATAR_BIG)}
        style={{
          top: `${(frame.centerY / frame.height) * 100}%`,
          width: `${(frame.avatar / frame.width) * 100}%`
        }}
        width={frame.avatar}
      />
    </div>
  );
};

export default StockPortfolioRing;
