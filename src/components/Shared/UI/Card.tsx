import { cva, type VariantProps } from "class-variance-authority";
import { type ElementType, type MouseEvent, memo, type ReactNode } from "react";
import cn from "@/helpers/cn";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";

/**
 * Two card roles, named so a call site states which one it wants:
 *
 *  - `row`   — a feed row: edge to edge with hairline top/bottom rules on
 *              mobile, flush and rule-free from `md` so a scrolling feed never
 *              competes with elevation. Separated by the list's own dividers,
 *              and square in both directions so the list never reads as a
 *              half-finished card.
 *  - `panel` — a framed surface: sidebar widgets, settings blocks, analytics
 *              cards. One hairline border, the 22px panel corner, no shadow.
 *
 * Elevation is reserved for true floats (modal, dropdown, sticky chrome) and is
 * never layered on a card, so border and shadow never compete.
 */
const cardVariants = cva("bg-surface-raised", {
  defaultVariants: { variant: "row" },
  variants: {
    variant: {
      panel: SURFACE_CARD_CLASS,
      row: "rounded-none border-border-default border-y md:rounded-none md:border-0 md:shadow-none"
    }
  }
});

interface CardProps extends VariantProps<typeof cardVariants> {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  onClick?: (event: MouseEvent<HTMLDivElement>) => void;
}

const Card = ({
  as: Tag = "div",
  children,
  className = "",
  variant = "row",
  onClick
}: CardProps) => {
  return (
    <Tag className={cn(cardVariants({ variant }), className)} onClick={onClick}>
      {children}
    </Tag>
  );
};

export default memo(Card);
