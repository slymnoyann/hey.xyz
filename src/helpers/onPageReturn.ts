/**
 * Someone is looking again, or the connection is back. Timers sleep in a tab
 * nobody looks at, and a request that was under way may never come back: this is
 * the moment to ask anew. Returning is several events at once, so a callback may
 * be called more than once.
 */
export const onPageReturn = (callback: () => void): (() => void) => {
  if (typeof document === "undefined") {
    return () => undefined;
  }

  const handleVisibility = () => {
    if (document.visibilityState === "visible") {
      callback();
    }
  };

  document.addEventListener("visibilitychange", handleVisibility);
  window.addEventListener("focus", callback);
  window.addEventListener("online", callback);
  window.addEventListener("pageshow", callback);

  return () => {
    document.removeEventListener("visibilitychange", handleVisibility);
    window.removeEventListener("focus", callback);
    window.removeEventListener("online", callback);
    window.removeEventListener("pageshow", callback);
  };
};
