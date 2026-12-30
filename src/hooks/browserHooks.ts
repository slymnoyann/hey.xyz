// Local replacements for the few `@uidotdev/usehooks` hooks Hey used.
// Behaviour mirrors @uidotdev/usehooks@2.4.1 one-to-one (same signatures,
// same defaults) so call sites only change their import path.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore
} from "react";
import { readServerMediaQuery } from "@/helpers/ssr/serverMediaQueries";
import { readServerVisibility } from "@/helpers/ssr/serverVisibility";

export const useDebounce = <T>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
};

const subscribeVisibilityChange = (callback: () => void) => {
  document.addEventListener("visibilitychange", callback);

  return () => document.removeEventListener("visibilitychange", callback);
};

const getVisibilitySnapshot = () => document.visibilityState;

// Server render and hydration only; see helpers/ssr/serverVisibility.
const getVisibilityServerSnapshot = (): DocumentVisibilityState =>
  readServerVisibility();

export const useVisibilityChange = (): boolean =>
  useSyncExternalStore(
    subscribeVisibilityChange,
    getVisibilitySnapshot,
    getVisibilityServerSnapshot
  ) === "visible";

export const useMediaQuery = (query: string): boolean => {
  const subscribe = useCallback(
    (callback: () => void) => {
      const matchMedia = window.matchMedia(query);

      matchMedia.addEventListener("change", callback);

      return () => matchMedia.removeEventListener("change", callback);
    },
    [query]
  );

  const getSnapshot = () => window.matchMedia(query).matches;

  // Server render and hydration only; see helpers/ssr/serverMediaQueries.
  const getServerSnapshot = (): boolean => readServerMediaQuery(query);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
};

interface IntersectionObserverOptions {
  root?: Element | Document | null;
  rootMargin?: string;
  threshold?: number | number[];
}

export const useIntersectionObserver = <T extends Element>(
  options: IntersectionObserverOptions = {}
): [(node: T | null) => void, IntersectionObserverEntry | null] => {
  const { threshold = 1, root = null, rootMargin = "0px" } = options;
  const [entry, setEntry] = useState<IntersectionObserverEntry | null>(null);
  const previousObserver = useRef<IntersectionObserver | null>(null);

  const customRef = useCallback(
    (node: T | null) => {
      if (previousObserver.current) {
        previousObserver.current.disconnect();
        previousObserver.current = null;
      }

      if (node?.nodeType === Node.ELEMENT_NODE) {
        const observer = new IntersectionObserver(
          ([nextEntry]) => setEntry(nextEntry),
          { root, rootMargin, threshold }
        );

        observer.observe(node);
        previousObserver.current = observer;
      }
    },
    [threshold, root, rootMargin]
  );

  return [customRef, entry];
};

interface CounterOptions {
  max?: number;
  min?: number;
}

interface CounterActions {
  decrement: () => void;
  increment: () => void;
  reset: () => void;
  set: (nextCount: number) => void;
}

export const useCounter = (
  startingValue = 0,
  options: CounterOptions = {}
): [number, CounterActions] => {
  const { min, max } = options;

  if (typeof min === "number" && startingValue < min) {
    throw new Error(
      `Your starting value of ${startingValue} is less than your min of ${min}.`
    );
  }

  if (typeof max === "number" && startingValue > max) {
    throw new Error(
      `Your starting value of ${startingValue} is greater than your max of ${max}.`
    );
  }

  const [count, setCount] = useState(startingValue);

  const increment = useCallback(() => {
    setCount((c) => (typeof max === "number" && c + 1 > max ? c : c + 1));
  }, [max]);

  const decrement = useCallback(() => {
    setCount((c) => (typeof min === "number" && c - 1 < min ? c : c - 1));
  }, [min]);

  const set = useCallback(
    (nextCount: number) => {
      setCount((c) => {
        if (typeof max === "number" && nextCount > max) {
          return c;
        }

        if (typeof min === "number" && nextCount < min) {
          return c;
        }

        return nextCount;
      });
    },
    [max, min]
  );

  const reset = useCallback(() => setCount(startingValue), [startingValue]);

  return [count, { decrement, increment, reset, set }];
};
