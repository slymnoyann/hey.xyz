import type { CSSProperties } from "react";
import cn from "@/helpers/cn";

interface SkeletonProps {
  className?: string;
  style?: CSSProperties;
}

const Skeleton = ({ className = "", style }: SkeletonProps) => {
  return <div aria-hidden className={cn("shimmer", className)} style={style} />;
};

export default Skeleton;
