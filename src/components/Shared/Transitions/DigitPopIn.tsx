import { type CSSProperties, memo, useState } from "react";
import cn from "@/helpers/cn";
import { digitChange, NO_DIGIT_CHANGE } from "@/helpers/digitChange";

interface DigitPopInProps {
  className?: string;
  title?: string;
  value: string;
}

/**
 * A counter whose changed digits pop in: from below when it grows, from above
 * when it shrinks. The others stay where they are; the whole number used to
 * blink on every like.
 */
const DigitPopIn = ({ className, title, value }: DigitPopInProps) => {
  const [shown, setShown] = useState({ change: NO_DIGIT_CHANGE, value });

  if (shown.value !== value) {
    setShown({ change: digitChange(shown.value, value), value });
  }

  const { changed, isFalling } = shown.change;
  // A row that is hidden and shown again would play it once more.
  const settle = (): void => {
    setShown({ change: NO_DIGIT_CHANGE, value });
  };

  return (
    <span
      className={cn(
        "t-digit-group",
        changed.length > 0 && isFalling && "is-falling",
        className
      )}
      title={title}
    >
      {changed.length === 0
        ? value
        : value.split("").map((char, index) => {
            const place = value.length - index;
            const order = changed.indexOf(place);

            // A new digit has a new key, so its animation starts by itself.
            return (
              <span
                className={cn("t-digit", order >= 0 && "is-new")}
                key={`${place}-${char}`}
                onAnimationEnd={
                  order === changed.length - 1 ? settle : undefined
                }
                style={
                  order > 0
                    ? ({ "--digit-order": order } as CSSProperties)
                    : undefined
                }
              >
                {char}
              </span>
            );
          })}
    </span>
  );
};

export default memo(DigitPopIn);
