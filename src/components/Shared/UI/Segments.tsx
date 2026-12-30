import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";

interface SegmentsProps<Key extends string | number> {
  active: Key;
  ariaLabel: string;
  className?: string;
  /** Many short options: they share what width there is, however little. */
  isDense?: boolean;
  /** The switch at the top of a sheet, where it is a step of its own. */
  isTall?: boolean;
  onSelect: (key: Key) => void;
  /** Hover or focus on an option: a chance to fetch what it will need. */
  onIntent?: (key: Key) => void;
  options: readonly { ariaLabel?: string; key: Key; label: string }[];
  /** How the options share the width, where one has more to say than another. */
  shares?: readonly number[];
}

const sum = (numbers: readonly number[]): number =>
  numbers.reduce((total, number) => total + number, 0);

/**
 * A short choice as one track. What each option takes of the width is said
 * beforehand, all the same as a rule, so nothing has to be measured to slide the
 * thumb.
 */
const Segments = <Key extends string | number>({
  active,
  ariaLabel,
  className,
  isDense = false,
  isTall = false,
  onIntent,
  onSelect,
  options,
  shares = options.map(() => 1)
}: SegmentsProps<Key>) => {
  const index = Math.max(
    0,
    options.findIndex((option) => option.key === active)
  );

  return (
    /* biome-ignore lint/a11y/useSemanticElements: a pressed-button group, as in the chart's range picker; a fieldset would add a legend to the layout. */
    <div
      aria-label={ariaLabel}
      className={cn(
        "relative grid rounded-full bg-surface-inset p-1",
        // A sheet is as light as this track in the dark.
        isTall && "dark:bg-surface-canvas",
        className
      )}
      role="group"
      style={{
        gridTemplateColumns: shares
          .map((share) => `minmax(0, ${share}fr)`)
          .join(" ")
      }}
    >
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-full bg-surface-raised shadow-card transition-transform duration-300 ease-standard dark:bg-fill-control"
        style={{
          transform: `translateX(${(sum(shares.slice(0, index)) / shares[index]) * 100}%)`,
          width: `calc((100% - 0.5rem) * ${shares[index] / sum(shares)})`
        }}
      />
      {options.map((option) => {
        const isActive = option.key === active;

        return (
          <button
            aria-label={option.ariaLabel}
            aria-pressed={isActive}
            className={cn(
              "relative z-local whitespace-nowrap rounded-full font-semibold tabular-nums transition-colors duration-150 ease-standard before:absolute before:inset-x-0 before:content-['']",
              isTall
                ? "min-h-9 text-sm before:-inset-y-1"
                : "min-h-7 text-xs before:-inset-y-2",
              isDense ? "min-w-0" : "min-w-11 px-2.5",
              isActive
                ? "text-text-primary"
                : "text-text-secondary hover:text-text-primary",
              FOCUS_RING_CLASS
            )}
            key={option.key}
            onClick={() => {
              if (!isActive) {
                hapticSelection();
                onSelect(option.key);
              }
            }}
            onFocus={() => onIntent?.(option.key)}
            onPointerEnter={() => onIntent?.(option.key)}
            type="button"
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

export default Segments;
