import {
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef
} from "react";
import { DialogPresenceContext } from "@/components/Shared/UI/DialogPresence";
import useTPresence from "@/hooks/useTPresence";

interface UseDialogLeaveResult {
  /** For the Headless UI `Dialog`. */
  dialogProps: {
    inert: boolean;
    open: boolean;
    ref: RefObject<HTMLDivElement | null>;
    static: true;
  };
  isClosing: boolean;
  isOpen: boolean;
  /** False from the tap that closes the dialog, or whatever it opened in. */
  isShown: boolean;
  /** Until the leave is over. */
  mounted: boolean;
  /** For the `Transition` around it, which unmounts it after the leave. */
  transitionProps: { afterLeave: () => void; show: boolean };
}

/**
 * Lets a dialog leave the screen the way it came in.
 *
 * Closed still means closed at the tap. Left to itself Headless UI keeps a
 * leaving dialog in charge until it is gone: it would swallow Escape and taps
 * meant for the page, and give the opener its focus back a third of a second
 * late. `open` and `static` part the two: the dialog is closed at once, and
 * what is left on screen is only its picture on the way out.
 */
const useDialogLeave = (
  show: boolean,
  closeMs?: number
): UseDialogLeaveResult => {
  const around = useContext(DialogPresenceContext);
  const isShown = show && !around?.isLeaving;
  const { handleAfterLeave, isClosing, isOpen, mounted } = useTPresence(
    isShown,
    closeMs
  );
  const dialogRef = useRef<HTMLDivElement>(null);
  const hold = around?.hold;

  useLayoutEffect(() => {
    if (isShown) {
      return;
    }

    // Headless UI hands the focus back only when nothing else has taken it.
    const focused = document.activeElement;

    if (
      focused instanceof HTMLElement &&
      dialogRef.current?.contains(focused)
    ) {
      focused.blur();
    }
  }, [isShown]);

  useEffect(() => (mounted ? hold?.() : undefined), [hold, mounted]);

  return {
    dialogProps: {
      inert: !isShown,
      open: isShown,
      ref: dialogRef,
      static: true
    },
    isClosing,
    isOpen,
    isShown,
    mounted,
    transitionProps: { afterLeave: handleAfterLeave, show: isShown }
  };
};

export default useDialogLeave;
