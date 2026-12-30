import { type ReactNode, useContext, useMemo, useState } from "react";
import { DialogPresenceContext } from "@/components/Shared/UI/DialogPresence";
import LeaveStill from "@/components/Shared/UI/LeaveStill";

interface DialogContentProps {
  children: ReactNode;
  isShown: boolean;
}

const holdNothing = () => () => undefined;

/**
 * The inside of a dialog. It starts over with each opening, also with one that
 * catches the dialog while it is still leaving: a tip for one post must not
 * come up with the amount typed for another.
 *
 * Whatever is still loading leaves as a still, so that nothing arrives on a
 * dialog that is already on its way out.
 */
const DialogContent = ({ children, isShown }: DialogContentProps) => {
  const hold = useContext(DialogPresenceContext)?.hold ?? holdNothing;
  const [opening, setOpening] = useState({ id: 0, isShown });

  if (opening.isShown !== isShown) {
    setOpening({ id: isShown ? opening.id + 1 : opening.id, isShown });
  }

  const presence = useMemo(
    () => ({ hold, isLeaving: !isShown }),
    [hold, isShown]
  );

  return (
    <DialogPresenceContext.Provider key={opening.id} value={presence}>
      <LeaveStill className="contents" ifLoading>
        {children}
      </LeaveStill>
    </DialogPresenceContext.Provider>
  );
};

export default DialogContent;
