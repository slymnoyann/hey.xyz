import { useEffect, useState } from "react";

/** Ticks so relative labels ("Just now", "1 min") move while the page stays open. */
const useNow = (intervalMs = 60_000): number => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [intervalMs]);

  return now;
};

export default useNow;
