import { Fragment, type ReactNode } from "react";
import PostedInGroup from "@/components/Post/Type/PostedInGroup";
import {
  usePostTranslateSlotPlacement,
  usePostTranslateSlotRef
} from "@/context/PostTranslateSlotContext";
import cn from "@/helpers/cn";
import type { PostGroupInfoFragment } from "@/indexer/generated";

const POST_CONTEXT_ROW_CLASS =
  "group/context @container mb-0 min-h-5 min-w-0 items-center gap-1 text-text-secondary text-xs leading-tight";

/** Under a thread line the row steps aside, so the text never crosses it. */
const CONNECTOR_INDENT_CLASS = "pl-[1.375rem] md:pl-[1.875rem]";

/** The thread line runs past the row, down the centre of the avatar column. */
const CONNECTOR_CLASS = {
  above:
    "relative before:absolute before:-top-3 before:bottom-0 before:left-[17.25px] before:w-[1.5px] before:rounded-full before:bg-border-strong before:content-[''] md:before:left-[21.25px]",
  detail:
    "relative before:absolute before:inset-y-0 before:left-[17.25px] before:w-[1.5px] before:rounded-full before:bg-border-strong before:content-[''] md:before:left-[21.25px]",
  feed: "relative before:absolute before:inset-y-0 before:left-[17.25px] before:w-[1.5px] before:rounded-full before:bg-border-strong before:content-[''] md:before:left-[21.25px]"
};

export interface PostContextRowProps {
  /** Applied only when the translation is the one thing on the row. */
  aloneClassName?: string;
  className?: string;
  connector?: keyof typeof CONNECTOR_CLASS | null;
  group?: PostGroupInfoFragment | null;
  leading?: ReactNode;
  trailing?: ReactNode;
}

/** Community, then who reposted, then pinned, then the translation control. */
const PostContextRow = ({
  aloneClassName,
  className,
  connector,
  group,
  leading,
  trailing
}: PostContextRowProps) => {
  const placement = usePostTranslateSlotPlacement();
  // In a feed the control lives in the header; this row must not claim it.
  const providedSlotRef = usePostTranslateSlotRef();
  const slotRef = placement === "context" ? providedSlotRef : null;
  const parts = [
    group ? <PostedInGroup group={group} key="group" /> : null,
    leading ? (
      <span
        className={cn(
          "inline-flex min-w-0 shrink items-center gap-1.5 overflow-x-clip whitespace-nowrap [&>a]:min-w-[5ch] [&>span:last-child]:shrink-[20] [&>span:last-child]:truncate",
          // Next to a community there is no room for the verb on a phone; the
          // repost icon already says it.
          group && "@max-[26rem]:[&>span:last-child]:sr-only"
        )}
        key="leading"
      >
        {leading}
      </span>
    ) : null,
    trailing ? (
      <span className="inline-flex shrink-0 items-center" key="trailing">
        {trailing}
      </span>
    ) : null
  ].filter((part) => part !== null);
  const isAlone = parts.length === 0;

  if (isAlone && !slotRef) {
    return null;
  }

  return (
    <div
      className={cn(
        POST_CONTEXT_ROW_CLASS,
        isAlone
          ? "hidden has-[[data-translate-slot]:not(:empty)]:flex"
          : "flex",
        className,
        isAlone ? aloneClassName : null,
        connector
          ? cn(CONNECTOR_INDENT_CLASS, CONNECTOR_CLASS[connector])
          : null
      )}
      data-parts={parts.length}
    >
      {parts.map((part, index) => (
        <Fragment key={part.key}>
          {index > 0 ? (
            <span aria-hidden className="shrink-0 text-text-secondary">
              ·
            </span>
          ) : null}
          {part}
        </Fragment>
      ))}
      {slotRef ? (
        <span
          className={cn(
            "inline-flex min-w-0 max-w-full shrink-0 items-center gap-1 empty:hidden",
            isAlone ? null : "before:content-['·']"
          )}
          data-translate-slot
          ref={slotRef}
        />
      ) : null}
    </div>
  );
};

export default PostContextRow;
