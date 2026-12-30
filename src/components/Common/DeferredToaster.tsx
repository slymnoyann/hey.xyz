import { XMarkIcon } from "@heroicons/react/24/outline";
import { memo, useEffect } from "react";
import { createPortal } from "react-dom";
import { Toaster, type ToasterProps, toast } from "sonner";
import { TOAST_ICONS } from "@/components/Shared/Toast/toastIcons";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";

/**
 * The single place every toast on the site is styled. Call sites only pick a
 * type (`toast.success | error | warning | info | loading`), an optional
 * `description` and an optional `action` — never their own look.
 *
 * Visual rules live in `src/styles.css` ("Toast standard"): sonner injects its
 * CSS unlayered at runtime, so overrides inside `@layer` never apply.
 *
 * Placement by viewport (`--hey-toast-offset-bottom`, styles.css):
 * - phone (≤600px, sonner's mobile breakpoint): full width, above the bottom
 *   nav and the compose FAB
 * - tablet (601–743px): bottom-right, same height as on phones
 * - desktop (≥744px, no bottom nav): bottom-right, 24px from the edges
 * Both lift further while the guest sign-up bar is on screen.
 */
const TOAST_OFFSET: ToasterProps["offset"] = {
  bottom: "var(--hey-toast-offset-bottom)",
  right: "1.5rem"
};

const MOBILE_TOAST_OFFSET: ToasterProps["mobileOffset"] = {
  bottom: "var(--hey-toast-offset-bottom)",
  left: "0.75rem",
  right: "0.75rem"
};

/** Long enough to read a two-line message; hover / focus pauses the timer. */
const TOAST_DURATION_MS = 5000;

const TOASTER_STYLE = { zIndex: "var(--z-index-toast)" } as const;

const DeferredToaster = () => {
  const { t } = useLocale();
  const { theme } = useTheme();

  // sonner shows only what is sent while its Toaster is mounted, and this one
  // comes after the reader's first touch: a notice from that very touch ("Link
  // copied") was lost. Sending it again under its id shows it.
  useEffect(() => {
    for (const missed of toast.getToasts()) {
      if (!("dismiss" in missed)) {
        toast(missed.title, missed);
      }
    }
  }, []);

  // The app root is its own stacking context, so inside it every modal (a body
  // portal) would cover and blur the toasts, whatever their z-index.
  return createPortal(
    <Toaster
      closeButton
      containerAriaLabel={t("common.accessibility.notifications")}
      duration={TOAST_DURATION_MS}
      gap={8}
      hotkey={["​"]}
      icons={{
        ...TOAST_ICONS,
        close: <XMarkIcon aria-hidden className="size-icon-sm" />
      }}
      mobileOffset={MOBILE_TOAST_OFFSET}
      offset={TOAST_OFFSET}
      position="bottom-right"
      style={TOASTER_STYLE}
      theme={theme as ToasterProps["theme"]}
      toastOptions={{
        className: "hey-toast",
        closeButtonAriaLabel: t("common.accessibility.dismiss")
      }}
      visibleToasts={3}
    />,
    document.body
  );
};

export default memo(DeferredToaster);
