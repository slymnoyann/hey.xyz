import cn from "@/helpers/cn";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/**
 * A price whose digits roll to their new value, each on its own drum.
 *
 * Keyed from the right, so the cents stay the cents when the figure gains a
 * digit. While a finger reads the chart the figure changes many times a second;
 * `isInstant` then sets the drums without rolling them.
 */
const RollingNumber = ({
  className,
  isInstant = false,
  text
}: {
  className?: string;
  isInstant?: boolean;
  text: string;
}) => (
  <span
    className={cn("inline-block whitespace-nowrap tabular-nums", className)}
  >
    <span className="sr-only">{text}</span>
    <span aria-hidden className="inline-flex leading-none">
      {[...text].map((character, index) => {
        const place = text.length - index;
        const digit = DIGITS.indexOf(character as (typeof DIGITS)[number]);

        return digit < 0 ? (
          <span key={`mark-${place}`}>{character}</span>
        ) : (
          <span
            className="inline-block h-[1em] overflow-hidden"
            key={`digit-${place}`}
          >
            <span
              className={cn(
                "flex flex-col",
                !isInstant &&
                  "transition-transform duration-300 ease-standard motion-reduce:transition-none"
              )}
              style={{ transform: `translateY(-${digit * 10}%)` }}
            >
              {DIGITS.map((option) => (
                <span className="block h-[1em]" key={option}>
                  {option}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  </span>
);

export default RollingNumber;
