import { ItalicIcon, StrikethroughIcon } from "@heroicons/react/24/outline";
import { useEditor } from "prosekit/react";
import type { ReactNode } from "react";
import BoldGlyph from "@/components/Composer/BoldGlyph";
import {
  composerToolbarActionActiveClassName,
  composerToolbarFormatActionClassName
} from "@/components/Composer/composerToolbarStyles";
import Tooltip from "@/components/Shared/UI/Tooltip";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import type { EditorExtension } from "@/helpers/prosekit/extension";
import { useLocale } from "@/hooks/useLocale";

const isApplePlatform = (): boolean =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

interface FormatButtonProps {
  children: ReactNode;
  disabled?: boolean;
  label: string;
  onClick: VoidFunction;
  pressed: boolean;
  shortcut: string;
}

const FormatButton = ({
  children,
  disabled = false,
  label,
  onClick,
  pressed,
  shortcut
}: FormatButtonProps) => {
  return (
    <Tooltip content={`${label} (${shortcut})`} placement="top" withDelay>
      <button
        aria-label={label}
        aria-pressed={pressed}
        className={cn(
          composerToolbarFormatActionClassName,
          pressed && composerToolbarActionActiveClassName
        )}
        disabled={disabled}
        onClick={() => {
          hapticSelection();
          onClick();
        }}
        onMouseDown={(event) => event.preventDefault()}
        type="button"
      >
        {children}
      </button>
    </Tooltip>
  );
};

const FormatToolbar = () => {
  const { t } = useLocale();
  const editor = useEditor<EditorExtension>({ update: true });
  const mod = isApplePlatform() ? "⌘" : "Ctrl+";
  const strikeShortcut = isApplePlatform() ? "⌘⇧X" : "Ctrl+Shift+X";

  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <FormatButton
        disabled={!editor.commands.toggleBold.canExec()}
        label={t("home.composer.format.bold")}
        onClick={() => editor.commands.toggleBold()}
        pressed={editor.marks.bold.isActive()}
        shortcut={`${mod}B`}
      >
        <BoldGlyph />
      </FormatButton>
      <FormatButton
        disabled={!editor.commands.toggleItalic.canExec()}
        label={t("home.composer.format.italic")}
        onClick={() => editor.commands.toggleItalic()}
        pressed={editor.marks.italic.isActive()}
        shortcut={`${mod}I`}
      >
        <ItalicIcon className="size-icon-md" />
      </FormatButton>
      <FormatButton
        disabled={!editor.commands.toggleStrike.canExec()}
        label={t("home.composer.format.strike")}
        onClick={() => editor.commands.toggleStrike()}
        pressed={editor.marks.strike.isActive()}
        shortcut={strikeShortcut}
      >
        <StrikethroughIcon className="size-icon-md" />
      </FormatButton>
    </div>
  );
};

export default FormatToolbar;
