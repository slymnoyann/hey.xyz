import { useEffect, useState } from "react";
import {
  type DailyHpCountdown,
  type DailyHpResetWindow,
  resolveCountdown
} from "@/helpers/dailyHpCard";

/**
 * Ticks a server-measured window down locally. Every reading comes from
 * `performance.now()`, so the countdown is immune to the device clock being
 * wrong and to the user changing it mid-session.
 */
const useCountdown = (
  resetWindow: DailyHpResetWindow | null
): DailyHpCountdown => {
  const [nowMs, setNowMs] = useState(() => performance.now());
  const receivedAtMs = resetWindow?.receivedAtMs ?? null;
  const resetSeconds = resetWindow?.resetSeconds ?? null;

  useEffect(() => {
    setNowMs(performance.now());

    if (receivedAtMs === null || resetSeconds === null || resetSeconds <= 0) {
      return;
    }

    const deadlineMs = receivedAtMs + resetSeconds * 1000;
    let intervalId = 0;

    const handleTick = () => {
      const nextMs = performance.now();
      setNowMs(nextMs);

      if (nextMs >= deadlineMs) {
        window.clearInterval(intervalId);
      }
    };

    intervalId = window.setInterval(handleTick, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [receivedAtMs, resetSeconds]);

  return resolveCountdown(resetWindow, nowMs);
};

export default useCountdown;
