import { type ReactNode, useLayoutEffect } from "react";
import { motionWaitMs } from "@/helpers/motion";
import { scheduleIdle } from "@/helpers/scheduleIdle";

interface BootSplashRemoverProps {
  children: ReactNode;
}

/**
 * How long to wait for the splash crossfade. Derived from the motion ladder at
 * call time instead of being a second number beside the inline CSS in
 * index.html: the stylesheet says 200ms, so this cannot say 220ms, and reading
 * it here keeps `getComputedStyle` out of module init.
 */
const bootFadeMs = (): number => motionWaitMs("base");
const BOOT_EXITING_CLASS = "hey-boot--exiting";

const prefersReducedMotion = (): boolean => {
  if (typeof window.matchMedia !== "function") {
    return false;
  }

  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

/**
 * Everything mounted at this point arrived while the splash was covering the
 * screen, so its entrance already happened behind the splash. Mark it before
 * dropping the flag: going from `animation: none` back to a named animation
 * starts a *new* animation, and the cold load would show a second rise roughly
 * 600ms after the splash is gone.
 */
const settleMountedEntrances = (): void => {
  const mounted = document.querySelectorAll<HTMLElement>(
    ".page-enter, .motion-route-enter, .guest-bar-enter"
  );

  for (const element of mounted) {
    element.dataset.motionSettled = "";
  }
};

const clearColdBootFlag = (): void => {
  settleMountedEntrances();
  document.documentElement.removeAttribute("data-cold-boot");
};

/** The server drew the first posts in the splash (bootPreview.inc.php). */
const isFeedPreviewVisible = (): boolean => {
  const preview = document.querySelector<HTMLElement>(
    "#_hey_boot[data-hey-preview='feed'] .hp"
  );

  // Not offsetParent: that also lays out the page, and this runs at boot.
  return Boolean(preview && getComputedStyle(preview).display !== "none");
};

/**
 * Showing the skeleton after real posts would be a step back, so the feed
 * preview stays until the posts under it are painted (or this long).
 */
const FEED_PREVIEW_HOLD_MS = 4000;

/**
 * The page frame every route renders, or a skeleton in its place. The list used
 * to name only what feeds have: Settings, Messages and Stocks were ready in
 * half a second and then sat behind the logo for the full two-second hold.
 */
const ROUTE_SHELL_SELECTOR = [
  "[data-page-shell]",
  "[aria-busy='true']",
  "article:not([data-hey-prerender])",
  "[data-sticky-feed-bar]",
  "[data-hey-lcp-media]"
]
  .map((selector) => `#_hey_ ${selector}`)
  .join(",");

const hasRouteShell = (isPreviewVisible: boolean): boolean => {
  if (isPreviewVisible) {
    return Boolean(
      document.querySelector("#_hey_ article:not([data-hey-prerender])")
    );
  }

  return Boolean(document.querySelector(ROUTE_SHELL_SELECTOR));
};

const waitForBootSplashRemoval = (
  splash: HTMLElement,
  onRemoved: () => void
): (() => void) => {
  let done = false;
  const complete = () => {
    if (done) {
      return;
    }

    done = true;
    splash.removeEventListener("transitionend", handleTransitionEnd);
    splash.remove();
    onRemoved();
  };

  const handleTransitionEnd = (event: TransitionEvent) => {
    if (event.target !== splash || event.propertyName !== "opacity") {
      return;
    }

    complete();
  };

  splash.addEventListener("transitionend", handleTransitionEnd);
  const timeoutId = window.setTimeout(complete, bootFadeMs());

  return () => {
    window.clearTimeout(timeoutId);
    splash.removeEventListener("transitionend", handleTransitionEnd);
  };
};

const fadeOutBootSplash = (onRemoved: () => void): (() => void) => {
  const splash = document.getElementById("_hey_boot");
  if (!splash) {
    onRemoved();
    return () => {};
  }

  if (prefersReducedMotion()) {
    splash.remove();
    onRemoved();
    return () => {};
  }

  if (splash.classList.contains(BOOT_EXITING_CLASS)) {
    if (window.getComputedStyle(splash).opacity === "0") {
      splash.remove();
      onRemoved();
      return () => {};
    }

    return waitForBootSplashRemoval(splash, onRemoved);
  }

  splash.classList.add(BOOT_EXITING_CLASS);
  return waitForBootSplashRemoval(splash, onRemoved);
};

/**
 * The app stylesheet is deferred (`media="print"` swapped on load, see
 * index.html and boot-activate-css.js). On a slow connection the route JS can
 * land first — the home route's modulepreload makes that common — and fading
 * the splash then showed the shell unstyled until the sheet arrived and moved
 * everything (a 0.35 layout shift on the guest home at Slow 4G). The splash
 * waits for the sheet too. Without such a link (the dev server injects CSS as
 * <style>) there is nothing to wait for.
 */
const whenAppStylesheetReady = (onReady: () => void): (() => void) => {
  const sheet = document.querySelector<HTMLLinkElement>(
    'link[rel="stylesheet"][href*="/assets/index-"]'
  );

  if (!sheet || sheet.sheet) {
    onReady();
    return () => {};
  }

  const handleDone = () => {
    sheet.removeEventListener("load", handleDone);
    sheet.removeEventListener("error", handleDone);
    onReady();
  };

  sheet.addEventListener("load", handleDone);
  // A failed sheet must not keep the splash up forever.
  sheet.addEventListener("error", handleDone);

  return () => {
    sheet.removeEventListener("load", handleDone);
    sheet.removeEventListener("error", handleDone);
  };
};

/**
 * Fade the HTML boot brand once the React route shell is present.
 * AppShell-shaped cold-boot prerender stays removed.
 */
const BootSplashRemover = ({ children }: BootSplashRemoverProps) => {
  useLayoutEffect(() => {
    let started = false;
    let rafId = 0;
    let attempts = 0;
    let cancelFade = () => {};
    let cancelColdBootIdle = () => {};
    let cancelStylesheetWait = () => {};
    const isPreviewVisible = isFeedPreviewVisible();
    const holdMs = isPreviewVisible ? FEED_PREVIEW_HOLD_MS : 2000;

    const handleSplashRemoved = () => {
      // With a server view on top, its handoff script sets this mark instead.
      if (!document.getElementById("_hey_sv")) {
        performance.mark("hey-takeover");
      }

      cancelColdBootIdle = scheduleIdle(clearColdBootFlag, {
        timeoutMs: 600
      });
    };

    const startFade = () => {
      if (started) {
        return;
      }

      started = true;
      cancelStylesheetWait = whenAppStylesheetReady(() => {
        cancelFade = fadeOutBootSplash(handleSplashRemoved);
      });
    };

    if (hasRouteShell(isPreviewVisible)) {
      startFade();
      return () => {
        cancelStylesheetWait();
        cancelFade();
        cancelColdBootIdle();
      };
    }

    const pollForShell = () => {
      attempts += 1;

      if (hasRouteShell(isPreviewVisible) || attempts >= (holdMs * 60) / 1000) {
        startFade();
        return;
      }

      rafId = window.requestAnimationFrame(pollForShell);
    };

    rafId = window.requestAnimationFrame(pollForShell);

    const cancelIdleFallback = scheduleIdle(startFade, {
      delayMs: holdMs,
      timeoutMs: 2000
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      cancelIdleFallback();
      cancelStylesheetWait();
      cancelFade();
      cancelColdBootIdle();
    };
  }, []);

  return children;
};

export default BootSplashRemover;
