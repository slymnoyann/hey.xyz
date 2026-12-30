import { useCallback } from "react";
import { withToast } from "@/helpers/lazyToast";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";

const legacyCopy = (text: string): boolean => {
  if (typeof document === "undefined" || !document.body) {
    return false;
  }

  const previousFocus =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const field = Object.assign(document.createElement("textarea"), {
    value: text
  });
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(field);
  field.select();

  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
};

const useCopyToClipboard = (
  text: string,
  successMessage?: string,
  errorMessage?: string
) => {
  return useCallback(async () => {
    const t = getStoredTranslator();
    const success = successMessage ?? t("settings.common.copied");
    const error = errorMessage ?? t("common.copyFailed");
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else if (!legacyCopy(text)) {
        throw new Error("Clipboard API not available");
      }

      withToast((toast) => toast.success(success));
    } catch {
      if (legacyCopy(text)) {
        withToast((toast) => toast.success(success));
        return;
      }

      withToast((toast) => toast.error(error));
    }
  }, [text, successMessage, errorMessage]);
};

export default useCopyToClipboard;
