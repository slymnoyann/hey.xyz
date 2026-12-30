import type { HTMLAttributes, JSX, ReactNode, Ref } from "react";
import { createElement } from "react";
import cn from "@/helpers/cn";

interface TypographyProps
  extends Omit<HTMLAttributes<HTMLElement>, "children" | "ref"> {
  as?: keyof JSX.IntrinsicElements;
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLElement>;
}

const headingClassName = "scroll-mt-20 text-balance tracking-tight";

/**
 * Every step shares the heading treatment and differs only in scale. `cn` is
 * tailwind-merge, so a call site that passes its own size or colour wins
 * without needing `!`.
 */
const createHeading = (
  defaultTag: keyof JSX.IntrinsicElements,
  scale: string
) => {
  const Heading = ({
    as = defaultTag,
    children,
    className = "",
    ref,
    ...rest
  }: TypographyProps) =>
    createElement(
      as,
      { className: cn(scale, headingClassName, className), ref, ...rest },
      children
    );

  return Heading;
};

export const H2 = createHeading("h2", "text-2xl font-semibold sm:text-3xl");

export const H3 = createHeading("h3", "text-lg font-semibold sm:text-2xl");

export const H4 = createHeading("h4", "text-lg font-semibold");

export const H5 = createHeading("h5", "text-base font-semibold sm:text-lg");

export const H6 = createHeading("h6", "text-sm font-semibold");

/**
 * Body copy. The default is `text-primary`; a call site that wants metadata
 * weight passes `text-text-secondary`, which tailwind-merge resolves.
 *
 * These exist so the two most repeated class strings in the app —
 * `text-sm text-text-secondary` and `text-text-secondary text-xs` — are named
 * once instead of retyped at every `<p>`.
 */
export const Text = ({
  as = "p",
  children,
  className = "",
  ref,
  ...rest
}: TypographyProps) =>
  createElement(
    as,
    { className: cn("text-sm text-text-primary", className), ref, ...rest },
    children
  );

/** Secondary metadata: hints, timestamps, helper lines. */
export const Caption = ({
  as = "p",
  children,
  className = "",
  ref,
  ...rest
}: TypographyProps) =>
  createElement(
    as,
    { className: cn("text-text-secondary text-xs", className), ref, ...rest },
    children
  );
