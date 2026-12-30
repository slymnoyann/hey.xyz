import { PaperClipIcon } from "@heroicons/react/24/outline";
import type { ChangeEventHandler } from "react";
import { useId } from "react";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";

interface ChooseFileProps {
  onChange: ChangeEventHandler<HTMLInputElement>;
  disabled?: boolean;
}

const ChooseFile = ({ onChange, disabled }: ChooseFileProps) => {
  const { t } = useLocale();
  const id = useId();

  return (
    <div className="flex items-center space-x-2">
      <label
        className={cn(
          "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-border-default bg-surface-raised px-4 font-medium text-sm text-text-primary outline-none transition-colors duration-150 ease-standard hover:border-border-strong hover:bg-surface-hover dark:border-border-strong",
          disabled && "pointer-events-none opacity-50"
        )}
        htmlFor={id}
      >
        <PaperClipIcon aria-hidden className="size-icon-sm" />
        <span>{t("shared.chooseFile")}</span>
      </label>
      <input
        accept="image/png,image/jpeg,image/gif,image/webp"
        className="hidden"
        disabled={disabled}
        id={id}
        onChange={onChange}
        onClick={(event) => {
          (event.target as HTMLInputElement).value = "";
        }}
        type="file"
      />
    </div>
  );
};

export default ChooseFile;
