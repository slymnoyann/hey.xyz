import type { ReactNode } from "react";
import { Link } from "react-router";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";

interface SearchSectionProps {
  children: ReactNode;
  /** Where the rest of the list is. */
  moreLabel: string;
  moreTo: string;
  title: string;
}

/** One part of the page before anything is typed: a name, a way on, a list. */
const SearchSection = ({
  children,
  moreLabel,
  moreTo,
  title
}: SearchSectionProps) => (
  <section aria-label={title}>
    <div className="flex min-h-11 items-center justify-between gap-3 px-4 sm:px-5">
      <h2 className="min-w-0 py-2 font-bold text-lg text-text-primary leading-snug tracking-tight">
        {title}
      </h2>
      <Link
        className={cn(
          "-mr-2 inline-flex h-11 shrink-0 items-center rounded-full px-2 font-medium text-brand-text text-sm hover:underline",
          FOCUS_RING_CLASS
        )}
        onClick={() => hapticSelection()}
        to={moreTo}
      >
        {moreLabel}
      </Link>
    </div>
    {children}
  </section>
);

export default SearchSection;
