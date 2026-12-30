import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import useLastShown from "@/hooks/useLastShown";

interface DialogPresenceValue {
  /** Keeps the dialog mounted until the returned function is called. */
  hold: () => () => void;
  /** Closed, and on its way off the screen. */
  isLeaving: boolean;
}

export const DialogPresenceContext = createContext<DialogPresenceValue | null>(
  null
);

/**
 * For content that has to act at the tap that closes its dialog instead of when
 * it unmounts, which is only once the dialog has left the screen.
 */
export const useIsDialogLeaving = (): boolean =>
  useContext(DialogPresenceContext)?.isLeaving ?? false;

interface DialogPresenceProps {
  children: ReactNode;
}

/**
 * Around a dialog that is mounted only while it is open, so that it can leave
 * the screen before it is gone:
 *
 *   <DialogPresence>{isOpen ? <Picker onClose={close} /> : null}</DialogPresence>
 */
const DialogPresence = ({ children }: DialogPresenceProps) => {
  const around = useContext(DialogPresenceContext);
  const [holds, setHolds] = useState(0);
  const isPresent = Boolean(children);
  const isHeld = holds > 0;
  const shown = useLastShown(isPresent, children);
  const isLeaving = !isPresent || Boolean(around?.isLeaving);

  const hold = useCallback(() => {
    setHolds((count) => count + 1);

    return () => setHolds((count) => count - 1);
  }, []);

  const holdAround = around?.hold;

  useEffect(() => (isHeld ? holdAround?.() : undefined), [holdAround, isHeld]);

  const presence = useMemo(() => ({ hold, isLeaving }), [hold, isLeaving]);

  if (!(isPresent || isHeld)) {
    return null;
  }

  return (
    <DialogPresenceContext.Provider value={presence}>
      {shown}
    </DialogPresenceContext.Provider>
  );
};

export default DialogPresence;
