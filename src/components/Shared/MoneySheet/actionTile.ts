import { buttonVariants } from "@/components/Shared/UI/Button";
import cn from "@/helpers/cn";

/**
 * The large buttons of a card about money, three in a row: a loan's steps, what
 * a wallet can do. A stand-in is built from the same classes and the same words,
 * unseen, so it is as tall in every language.
 *
 * On a phone the sign stands over its words, and the words of all three start
 * and end on the same lines.
 */
export const ACTION_TILE = {
  grid: "grid grid-cols-3 gap-2",
  label:
    "wrap-anywhere @md:mt-0 mt-2 max-w-full @md:self-end text-balance text-sm leading-tight",
  note: "@md:mt-0.5 mt-1 max-w-full wrap-anywhere self-start text-balance font-medium text-xs leading-snug",
  root: cn(
    buttonVariants({ outline: true }),
    "row-span-3 grid min-w-0 grid-rows-subgrid justify-items-center gap-0 rounded-panel px-1 pt-3 pb-2.5 text-center sm:px-1",
    "@md:row-span-1 @md:grid-cols-[auto_minmax(0,1fr)] @md:grid-rows-[auto_auto] @md:content-center @md:justify-items-start @md:gap-x-2.5 @md:px-3 @md:text-left"
  ),
  sign: "@md:row-span-2 flex size-10 items-center justify-center rounded-full"
} as const;
