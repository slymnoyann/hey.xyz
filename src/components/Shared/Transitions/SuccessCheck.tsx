import { memo, useLayoutEffect, useRef } from "react";
import cn from "@/helpers/cn";

interface SuccessCheckProps {
  className?: string;
  show: boolean;
}

const SuccessCheck = ({ className, show }: SuccessCheckProps) => {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const pathRef = useRef<SVGPathElement>(null);

  useLayoutEffect(() => {
    const path = pathRef.current;
    if (!path) {
      return;
    }

    const length = Math.ceil(path.getTotalLength()) + 1;
    path.style.strokeDasharray = String(length);
    path.style.strokeDashoffset = String(length);
  }, []);

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || !show) {
      return;
    }

    wrapper.setAttribute("data-state", "out");
    void wrapper.offsetWidth;
    wrapper.setAttribute("data-state", "in");
  }, [show]);

  return (
    <span
      aria-hidden
      className={cn("t-success-check", className)}
      data-state="out"
      ref={wrapperRef}
    >
      <svg fill="none" height="20" viewBox="0 0 20 20" width="20">
        <title>Success</title>
        <path
          d="M4.5 10.5 8 14l7.5-8"
          ref={pathRef}
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
        />
      </svg>
    </span>
  );
};

export default memo(SuccessCheck);
