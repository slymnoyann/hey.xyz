import { memo } from "react";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import { useLocale } from "@/hooks/useLocale";

interface DeveloperGuideCodeProps {
  code: string;
  copyLabel: string;
}

const DeveloperGuideCode = ({ code, copyLabel }: DeveloperGuideCodeProps) => {
  const { t } = useLocale();
  const copyCode = useCopyToClipboard(code, t("settings.common.copied"));
  // A line or two needs no bar above it: the button sits next to them.
  const isShort = code.split("\n").length < 3;

  const handleCopy = (): void => {
    void copyCode();
  };

  return (
    <div
      className={cn(
        "overflow-hidden",
        SURFACE_WELL_CLASS,
        isShort && "flex flex-row-reverse items-center"
      )}
    >
      <div
        className={cn(
          "flex items-center justify-end px-2 py-1",
          !isShort && "border-border-subtle border-b"
        )}
      >
        <button
          aria-label={copyLabel}
          className={cn(
            "min-h-9 rounded-control px-3 font-medium text-text-secondary text-xs transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover",
            FOCUS_RING_CLASS
          )}
          onClick={handleCopy}
          type="button"
        >
          {copyLabel}
        </button>
      </div>
      <pre
        className={cn(
          "overflow-x-auto p-3.5 font-mono text-text-primary text-xs leading-relaxed sm:p-4 sm:text-sm",
          isShort && "min-w-0 flex-1 whitespace-pre-wrap break-words"
        )}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
};

export default memo(DeveloperGuideCode);
