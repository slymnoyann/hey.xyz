import { useCallback, useEffect, useRef } from "react";

type AvatarHoverPhase = "in" | "out";

const useAvatarGroupHover = () => {
  const rootRef = useRef<HTMLDivElement | null>(null);

  const setShifts = useCallback(
    (activeIdx: number | null, phase: AvatarHoverPhase) => {
      const root = rootRef.current;
      if (!root) {
        return;
      }

      const cs = getComputedStyle(document.documentElement);
      const num = (name: string, fallback: number) => {
        const value = Number.parseFloat(cs.getPropertyValue(name));
        return Number.isFinite(value) ? value : fallback;
      };
      const ease = (name: string, fallback: string) =>
        cs.getPropertyValue(name).trim() || fallback;

      const lift = num("--avatar-lift", -4);
      const falloff = num("--avatar-falloff", 0.45);
      const scale = num("--avatar-scale", 1.05);
      const timingFunction =
        phase === "out"
          ? ease("--avatar-ease-out", "cubic-bezier(0.34, 3.85, 0.64, 1)")
          : ease("--avatar-ease-in", "cubic-bezier(0.22, 1, 0.36, 1)");

      root
        .querySelectorAll<HTMLElement>(".t-avatar")
        .forEach((element, index) => {
          element.style.transitionTimingFunction = timingFunction;
          if (activeIdx == null) {
            element.style.setProperty("--shift", "0px");
            element.style.setProperty("--scale-active", "1");
            return;
          }

          const distance = Math.abs(index - activeIdx);
          element.style.setProperty(
            "--shift",
            `${(lift * falloff ** distance).toFixed(3)}px`
          );
          element.style.setProperty(
            "--scale-active",
            index === activeIdx ? String(scale) : "1"
          );
        });
    },
    []
  );

  useEffect(() => {
    return () => {
      setShifts(null, "out");
    };
  }, [setShifts]);

  return { rootRef, setShifts };
};

export default useAvatarGroupHover;
