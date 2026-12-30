import { useEffect, useState } from "react";
import { type NavigateFunction, useNavigate } from "react-router";
import cn from "@/helpers/cn";
import { startCountdown } from "@/helpers/countdown";
import { NUMERIC_CLASS } from "@/helpers/designSystem";
import { isTypingContext } from "@/helpers/isTypingContext";
import {
  navigateBackWithHistoryFallback,
  shouldHomeRestoreFeedFromDetailOverlay
} from "@/helpers/navigation/navigateBackFromPostDetailOverlay";
import safeStartViewTransition from "@/helpers/safeStartViewTransition";
import { useLocale } from "@/hooks/useLocale";

const REDIRECT_SECONDS = 5;

/** The tab is in the background, or somebody is typing or has a window open. */
const isReaderBusy = (): boolean => {
  const { activeElement } = document;

  return (
    document.hidden ||
    isTypingContext(activeElement) ||
    Boolean(
      activeElement?.closest(
        '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'
      )
    )
  );
};

const goHome = (navigate: NavigateFunction, pathname: string): void => {
  // The feed is right behind this page: uncover it where it was left.
  if (shouldHomeRestoreFeedFromDetailOverlay(pathname, "/")) {
    navigateBackWithHistoryFallback(navigate, "/", pathname);
    return;
  }

  // In place of this page: going back must not lead here again.
  safeStartViewTransition(() => navigate("/", { replace: true }));
};

interface HomeRedirectProps {
  /** The address nothing was found at. */
  pathname: string;
}

/** Counts down under a missing page and then leaves for the home page. */
const HomeRedirect = ({ pathname }: HomeRedirectProps) => {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    void import("@/components/Home").catch(() => {});

    return startCountdown({
      // The address changes with a press on a link, the page only once the next
      // one has loaded.
      isHeld: () => window.location.pathname !== pathname || isReaderBusy(),
      onDone: () => goHome(navigate, pathname),
      onTick: setSecondsLeft,
      seconds: REDIRECT_SECONDS
    });
  }, [navigate, pathname]);

  const [before, after] = t("shared.notFound.redirecting").split("{seconds}");

  return (
    <p
      className={cn("mt-6 text-sm text-text-secondary", NUMERIC_CLASS)}
      role="timer"
    >
      {before}
      <span className="t-digit-group is-falling font-semibold text-text-primary">
        <span
          className={cn("t-digit", secondsLeft < REDIRECT_SECONDS && "is-new")}
          key={secondsLeft}
        >
          {secondsLeft}
        </span>
      </span>
      {after}
    </p>
  );
};

export default HomeRedirect;
