import type { ReactNode } from "react";
import { Link } from "react-router";
import cn from "@/helpers/cn";

interface MetaDetailsProps {
  children: ReactNode;
  className?: string;
  href?: string;
  icon: ReactNode;
  onClick?: () => void;
}

/** One fact under a bio: a 16px line icon and a label on the same centre line. */
export const PROFILE_META_ITEM_CLASS =
  "inline-flex min-w-0 max-w-full items-center gap-1.5 text-sm text-text-secondary";

const MetaDetails = ({
  children,
  className,
  href,
  icon,
  onClick
}: MetaDetailsProps) => {
  const content = (
    <>
      <span className="inline-flex size-icon-sm shrink-0 items-center justify-center text-text-secondary [&_svg]:size-full">
        {icon}
      </span>
      <span className="min-w-0 truncate">{children}</span>
    </>
  );

  if (href) {
    return (
      <Link
        className={cn(
          PROFILE_META_ITEM_CLASS,
          "font-medium text-text-primary underline-offset-2 outline-hidden hover:underline focus-visible:underline",
          // One 20px text line: widen its tap target to 44px, not its box.
          "relative rounded-control after:absolute after:-inset-x-1 after:-inset-y-3",
          className
        )}
        onClick={onClick}
        rel="ugc nofollow noopener noreferrer"
        target="_blank"
        to={href}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className={cn(PROFILE_META_ITEM_CLASS, className)}>{content}</div>
  );
};

export default MetaDetails;
