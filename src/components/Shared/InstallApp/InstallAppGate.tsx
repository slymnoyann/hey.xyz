import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import {
  getInstallMethod,
  type InstallMethod,
  isInstallDismissed,
  isReturningVisitor
} from "@/helpers/installPrompt";

const loadInstallAppSheet = () => import("./InstallAppSheet");
const InstallAppSheet = lazy(loadInstallAppSheet);

/** Time on screen before asking, so it never covers a page someone just opened. */
const ASK_AFTER_MS = 12_000;
const CHECK_EVERY_MS = 1000;

/** Never on top of another dialog or while someone is typing. */
const isBusy = (): boolean =>
  document.querySelector("[role='dialog'], [role='alertdialog']") !== null ||
  document.activeElement?.matches(
    "input, textarea, select, [contenteditable='true']"
  ) === true;

/**
 * Decides when to invite someone to install Hey. A first visit must include at
 * least one in-app page change, so a reader arriving from a search result is
 * never met by a dialog (search engines rank such pages lower, too).
 */
const InstallAppGate = () => {
  const { pathname } = useLocation();
  const firstPathRef = useRef(pathname);
  const hasNavigatedRef = useRef(false);
  const [method, setMethod] = useState<InstallMethod | null>(null);

  if (pathname !== firstPathRef.current) {
    hasNavigatedRef.current = true;
  }

  useEffect(() => {
    if (isInstallDismissed()) {
      return;
    }

    const returning = isReturningVisitor();
    let visibleMs = 0;

    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") {
        return;
      }

      visibleMs += CHECK_EVERY_MS;

      if (
        visibleMs < ASK_AFTER_MS ||
        !(returning || hasNavigatedRef.current) ||
        isBusy()
      ) {
        return;
      }

      const next = getInstallMethod();

      if (next) {
        window.clearInterval(timer);
        void loadInstallAppSheet()
          .then(() => setMethod(next))
          .catch(() => undefined);
      }
    }, CHECK_EVERY_MS);

    return () => window.clearInterval(timer);
  }, []);

  return method ? (
    <Suspense fallback={null}>
      <InstallAppSheet method={method} />
    </Suspense>
  ) : null;
};

export default InstallAppGate;
