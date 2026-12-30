import { memo } from "react";
import cn from "@/helpers/cn";

interface SlugProps {
  className?: string;
  prefix?: string;
  slug: string;
  useBrandColor?: boolean;
}

const Slug = ({
  className = "",
  prefix = "",
  slug,
  useBrandColor = false
}: SlugProps) => {
  return (
    <span
      className={cn(
        useBrandColor ? "text-brand-text" : "text-text-secondary",
        className
      )}
      translate="no"
    >
      {prefix}
      {slug}
    </span>
  );
};

export default memo(Slug);
