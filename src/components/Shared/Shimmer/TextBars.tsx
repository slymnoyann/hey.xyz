import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";

/** More lines than any text in a card takes. */
const MAX_BARS = 6;

interface TextBarProps {
  barClassName: string;
  className?: string;
}

/**
 * A bar inside the same line box the real text uses, so a skeleton line is
 * exactly as tall as the line it stands in for, in every locale and size.
 */
export const TextBar = ({ barClassName, className }: TextBarProps) => (
  <span className={cn("block", className)}>
    <Skeleton
      className={cn(
        "inline-block h-[0.75em] rounded align-middle",
        barClassName
      )}
    />
  </span>
);

interface TextBarsProps {
  children: string;
  className?: string;
}

/**
 * As many bars as the real text has lines. The words are there, unseen, and
 * wrap as they will in the card: how many lines that takes differs by language.
 */
export const TextBars = ({ children, className }: TextBarsProps) => (
  <div className={cn("relative overflow-hidden", className)}>
    <p className="invisible">{children}</p>
    <div className="absolute inset-0">
      {Array.from({ length: MAX_BARS }, (_, index) => (
        <TextBar barClassName="w-full" key={`bar-${index}`} />
      ))}
    </div>
  </div>
);
