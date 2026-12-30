import { isMainScrollIdle } from "@/store/non-persisted/scroll/useMainScrollIdleStore";

interface ScheduleIdleOptions {
  /** Minimum wall-clock delay before idle scheduling (rIC can otherwise fire during cold boot). */
  delayMs?: number;
  timeoutMs?: number;
}

export const scheduleIdle = (
  callback: () => void,
  options: ScheduleIdleOptions = {}
): (() => void) => {
  const delayMs = options.delayMs ?? 0;
  const timeoutMs = options.timeoutMs ?? 0;
  let cancelled = false;
  let handle: ReturnType<typeof setTimeout> | number | null = null;
  let delayHandle: ReturnType<typeof setTimeout> | null = null;

  const clearIdleHandle = (): void => {
    if (handle == null) {
      return;
    }

    if (typeof handle === "number" && "cancelIdleCallback" in window) {
      (
        window as typeof window & {
          cancelIdleCallback: (h: number) => void;
        }
      ).cancelIdleCallback(handle);
    } else {
      clearTimeout(handle as ReturnType<typeof setTimeout>);
    }

    handle = null;
  };

  const attempt = (): void => {
    if (cancelled) {
      return;
    }

    const invoke = (): void => {
      if (cancelled) {
        return;
      }

      if (isMainScrollIdle()) {
        callback();
        return;
      }

      handle = setTimeout(invoke, 80);
    };

    if ("requestIdleCallback" in window) {
      handle = window.requestIdleCallback(invoke, {
        timeout: timeoutMs || 1000
      });
    } else {
      handle = setTimeout(invoke, timeoutMs);
    }
  };

  if (delayMs > 0) {
    delayHandle = setTimeout(attempt, delayMs);
  } else {
    attempt();
  }

  return () => {
    cancelled = true;

    if (delayHandle != null) {
      clearTimeout(delayHandle);
      delayHandle = null;
    }

    clearIdleHandle();
  };
};
