import { useLayoutEffect, useRef, useState } from "react";
import cn from "@/helpers/cn";
import { readCssDurationMs } from "@/helpers/transitionsDev";

interface SwappingTextProps {
  className?: string;
  value: string;
}

const resetSwapState = (element: HTMLElement | null) => {
  element?.classList.remove("is-exit", "is-enter-start");
};

const SwappingText = ({ className, value }: SwappingTextProps) => {
  const elementRef = useRef<HTMLSpanElement>(null);
  const displayedRef = useRef(value);
  const [displayed, setDisplayed] = useState(value);

  useLayoutEffect(() => {
    const element = elementRef.current;

    if (value === displayedRef.current) {
      resetSwapState(element);
      return;
    }

    if (!element) {
      displayedRef.current = value;
      setDisplayed(value);
      return;
    }

    element.classList.remove("is-enter-start");
    element.classList.add("is-exit");
    const duration = readCssDurationMs("--text-swap-dur", 200);
    const timeout = window.setTimeout(() => {
      displayedRef.current = value;
      setDisplayed(value);
      element.classList.remove("is-exit");
      element.classList.add("is-enter-start");
      void element.offsetHeight;
      element.classList.remove("is-enter-start");
    }, duration);

    return () => {
      window.clearTimeout(timeout);
      resetSwapState(element);
    };
  }, [value]);

  return (
    <span className={cn("t-text-swap", className)} ref={elementRef}>
      {displayed}
    </span>
  );
};

export default SwappingText;
