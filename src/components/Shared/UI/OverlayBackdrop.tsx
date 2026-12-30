import type { SyntheticEvent } from "react";
import cn from "@/helpers/cn";
import { OVERLAY_BACKDROP_CLASS } from "@/helpers/designSystem";

interface OverlayBackdropProps {
  isOpen: boolean;
  isSheet: boolean;
  onClick?: (event: SyntheticEvent) => void;
}

/** The veil behind a dialog. It comes and goes in step with the panel. */
const OverlayBackdrop = ({
  isOpen,
  isSheet,
  onClick
}: OverlayBackdropProps) => (
  <div
    aria-hidden="true"
    className={cn(
      "fixed inset-0 transition-opacity ease-standard motion-reduce:transition-none",
      OVERLAY_BACKDROP_CLASS,
      isSheet ? "duration-300" : isOpen ? "duration-200" : "duration-150",
      !isOpen && "opacity-0"
    )}
    onClick={onClick}
  />
);

export default OverlayBackdrop;
