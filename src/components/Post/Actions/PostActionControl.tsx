import { memo, type ReactNode } from "react";
import DigitPopIn from "@/components/Shared/Transitions/DigitPopIn";
import cn from "@/helpers/cn";
import {
  formatPostActionDisplayCount,
  formatPostActionDisplayCountFull
} from "@/helpers/postActionCountCap";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import {
  getPostActionChipControlRowClassName,
  type PostActionChrome,
  postActionCountGutterClassName
} from "./postActionStyles";

interface PostActionControlProps {
  children: ReactNode | ((countNode: ReactNode) => ReactNode);
  chrome?: PostActionChrome;
  className?: string;
  count?: number;
  countClassName?: string;
  showInlineCount?: boolean;
}

const PostActionControl = ({
  children,
  chrome = "default",
  className,
  count = 0,
  countClassName,
  showInlineCount = true
}: PostActionControlProps) => {
  const sanitizedCount = sanitizePostStatCount(count);
  /**
   * Feed always reserves the 2ch numeral seat, even at zero, so the glyph does
   * not move when a count arrives. Reels only render the seat when there is a
   * digit; its pill keeps the glyph pinned with the same slot layout.
   */
  const reserveCountSlot = showInlineCount && chrome === "feed";
  const showDigits = showInlineCount && sanitizedCount > 0;
  /**
   * Only the feed slot needs the 2ch floor: it keeps the grid from reflowing
   * when a count appears. A reels pill sizes to its content, so the floor would
   * leave a gap between the glyph and a single digit.
   */
  const countGutterClassName = cn(
    postActionCountGutterClassName,
    chrome === "reels" && "min-w-0"
  );
  const countNode =
    reserveCountSlot || showDigits ? (
      <DigitPopIn
        className={cn(countGutterClassName, countClassName)}
        title={
          sanitizedCount > 0
            ? formatPostActionDisplayCountFull(sanitizedCount)
            : undefined
        }
        value={showDigits ? formatPostActionDisplayCount(sanitizedCount) : ""}
      />
    ) : null;

  return (
    <div
      className={cn(getPostActionChipControlRowClassName(chrome), className)}
    >
      {typeof children === "function" ? (
        children(countNode)
      ) : (
        <>
          {children}
          {countNode}
        </>
      )}
    </div>
  );
};

export default memo(PostActionControl);
