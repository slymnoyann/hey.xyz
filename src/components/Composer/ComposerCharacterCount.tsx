import { memo, useMemo } from "react";
import {
  COMPOSER_CHAR_COUNT_VISIBLE_REMAINING,
  COMPOSER_CHAR_WARNING_REMAINING,
  COMPOSER_MAX_CHARACTERS
} from "@/data/constants";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

interface ComposerCharacterCountProps {
  count: number;
  max?: number;
}

const RING_SIZE_PX = 28;
const STROKE_WIDTH = 2;
const RADIUS = (RING_SIZE_PX - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const ComposerCharacterCount = ({
  count,
  max = COMPOSER_MAX_CHARACTERS
}: ComposerCharacterCountProps) => {
  const { t } = useLocale();

  const { progress, remaining, showCount, showRing, strokeClass } =
    useMemo(() => {
      const safeProgress = Math.min(Math.max(count / max, 0), 1);
      const charsRemaining = max - count;

      let ringStrokeClass = "stroke-brand-600";

      if (count > max) {
        ringStrokeClass = "stroke-danger-500";
      } else if (safeProgress >= 0.9) {
        ringStrokeClass = "stroke-warning-500";
      }

      return {
        progress: safeProgress,
        remaining: charsRemaining,
        showCount: charsRemaining <= COMPOSER_CHAR_COUNT_VISIBLE_REMAINING,
        showRing: count > max || safeProgress >= 0.8,
        strokeClass: ringStrokeClass
      };
    }, [count, max]);

  const ariaLabel = formatTranslation(t("home.composer.characterCountAria"), {
    count: String(count),
    max: String(max),
    remaining: String(remaining)
  });

  // Do not steal 40px of toolbar width when well below the limit; keep SR readout.
  if (!showRing) {
    return (
      <output aria-label={ariaLabel} aria-live="polite" className="sr-only" />
    );
  }

  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <output
      aria-label={ariaLabel}
      aria-live="polite"
      className="relative flex size-7 shrink-0 items-center justify-center"
    >
      <svg
        aria-hidden
        className="size-7 -rotate-90"
        focusable="false"
        viewBox={`0 0 ${RING_SIZE_PX} ${RING_SIZE_PX}`}
      >
        <title> </title>
        <circle
          className="stroke-brand-500/20"
          cx={RING_SIZE_PX / 2}
          cy={RING_SIZE_PX / 2}
          fill="none"
          r={RADIUS}
          strokeWidth={STROKE_WIDTH}
        />
        <circle
          className={cn(
            "transition-[stroke-dashoffset,stroke] duration-200",
            strokeClass
          )}
          cx={RING_SIZE_PX / 2}
          cy={RING_SIZE_PX / 2}
          fill="none"
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          strokeWidth={STROKE_WIDTH}
        />
      </svg>
      {showCount ? (
        <span
          className={cn(
            "absolute font-semibold text-sm tabular-nums leading-none",
            count > max
              ? "text-danger-text"
              : remaining <= COMPOSER_CHAR_WARNING_REMAINING
                ? "text-warning-text"
                : "text-text-secondary"
          )}
        >
          {remaining}
        </span>
      ) : null}
    </output>
  );
};

export default memo(ComposerCharacterCount);
