import type { ReactNode } from "react";
import { memo } from "react";
import ComposerSheet from "@/components/Shared/UI/ComposerSheet";

interface NewPostComposerShellProps {
  children: ReactNode;
  darkSurface?: boolean;
  onClose?: () => void;
  show: boolean;
  title?: ReactNode;
  mode?: "dialog" | "overlay";
}

/** Shared shell for create/comment/edit composers (ComposerSheet). */
const NewPostComposerShell = ({
  children,
  darkSurface = false,
  onClose,
  show,
  title,
  mode = "dialog"
}: NewPostComposerShellProps) => (
  <ComposerSheet
    darkSurface={darkSurface}
    mode={mode}
    onClose={onClose}
    show={show}
    title={title}
  >
    {children}
  </ComposerSheet>
);

export default memo(NewPostComposerShell);
