import { useCallback, useRef } from "react";
import { readCssDurationMs } from "@/helpers/transitionsDev";

const useInputErrorShake = () => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const revertTimerRef = useRef<number | null>(null);

  const clearError = useCallback(() => {
    const wrap = wrapRef.current;
    const input = wrap?.querySelector<HTMLElement>(".t-input");
    if (revertTimerRef.current) {
      window.clearTimeout(revertTimerRef.current);
      revertTimerRef.current = null;
    }
    wrap?.classList.remove("is-error");
    input?.classList.remove("is-error", "is-shaking");
  }, []);

  const showError = useCallback(() => {
    const wrap = wrapRef.current;
    const input = wrap?.querySelector<HTMLElement>(".t-input");
    if (!wrap || !input) {
      return;
    }

    wrap.classList.add("is-error");
    input.classList.add("is-error");
    input.classList.remove("is-shaking");
    void input.offsetWidth;
    input.classList.add("is-shaking");

    const shakeMs =
      readCssDurationMs("--shake-dur-a", 80) * 2 +
      readCssDurationMs("--shake-dur-b", 60) * 2;
    window.setTimeout(() => input.classList.remove("is-shaking"), shakeMs + 20);

    if (revertTimerRef.current) {
      window.clearTimeout(revertTimerRef.current);
    }
    const hold = readCssDurationMs("--revert-hold", 3000);
    revertTimerRef.current = window.setTimeout(() => {
      revertTimerRef.current = null;
      wrap.classList.remove("is-error");
      input.classList.remove("is-error");
    }, shakeMs + hold);
  }, []);

  return { clearError, showError, wrapRef };
};

export default useInputErrorShake;
