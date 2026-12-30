import { useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";

interface UseTPresenceResult {
  handleAfterLeave: () => void;
  isClosing: boolean;
  isOpen: boolean;
  mounted: boolean;
}

/**
 * Keeps an overlay mounted for the length of its leave transition: until
 * `handleAfterLeave`, or for `closeMs` where nothing else tells when it is over.
 *
 * The open state goes one frame after `show` does. Headless UI switches
 * transitions off while it prepares a leave, so a class dropped in that same
 * frame lands without moving and the overlay is simply gone. It then looks for
 * a running transition two frames on, hence `flushSync`: on a busy phone an
 * ordinary update can come after that, and be too late.
 */
const useTPresence = (show: boolean, closeMs?: number): UseTPresenceResult => {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(show);

  useLayoutEffect(() => {
    if (!show) {
      const leaving = requestAnimationFrame(() =>
        flushSync(() => setIsOpen(false))
      );
      return () => cancelAnimationFrame(leaving);
    }

    setMounted(true);
    const frame = requestAnimationFrame(() => {
      setIsOpen(true);
    });
    const timeout = window.setTimeout(() => {
      setIsOpen(true);
    }, 32);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [show]);

  useLayoutEffect(() => {
    if (show || closeMs === undefined) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setMounted(false);
    }, closeMs);

    return () => window.clearTimeout(timeout);
  }, [closeMs, show]);

  const handleAfterLeave = () => {
    setIsOpen(false);
    setMounted(false);
  };

  return {
    handleAfterLeave,
    isClosing: !(show || isOpen),
    isOpen,
    mounted
  };
};

export default useTPresence;
