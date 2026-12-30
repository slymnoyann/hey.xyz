import { afterNextPaint } from "@/helpers/afterNextPaint";
import {
  beginNavigationTransition,
  resetNavigationTransition
} from "@/helpers/navigation/navigationLifecycle";
import {
  applyViewTransitionTier,
  isCoarsePointerDevice,
  shouldUseViewTransition
} from "@/helpers/navigation/sharedElementMorph";

type ViewTransitionCapableDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    finished: Promise<void>;
    ready?: Promise<void>;
    updateCallbackDone?: Promise<void>;
  };
};

/**
 * How long the "a view transition owns this navigation" flag may stay set.
 * A transition that never resolves (a dropped frame, a throw inside the
 * callback, a browser bug) would otherwise leave `.page-enter` permanently
 * disabled and every later navigation would land with no entrance at all.
 *
 * Generous on purpose: the callback waits for the route chunk, so a navigation
 * on a slow connection can legitimately take seconds. A net that fires during
 * normal use is worse than no net — it would clear the flag mid-transition and
 * let the route rise run underneath the morph.
 */
const VT_OWNERSHIP_TIMEOUT_MS = 5000;

/**
 * Monotonic token, not a boolean. In a fast back/forward the older transition
 * can settle after the newer one has already started; a boolean would let the
 * stale completion clear the flag the new transition depends on.
 */
let viewTransitionSequence = 0;

const beginViewTransitionOwnership = (): number => {
  viewTransitionSequence += 1;
  const sequence = viewTransitionSequence;

  if (typeof document !== "undefined") {
    document.documentElement.dataset.vtActive = String(sequence);
  }

  return sequence;
};

const endViewTransitionOwnership = (sequence: number): void => {
  if (typeof document === "undefined") {
    return;
  }

  if (document.documentElement.dataset.vtActive !== String(sequence)) {
    return;
  }

  /*
   * The route mounted while the view transition owned it, so its entrance
   * already happened as part of the morph. Mark it before dropping the flag:
   * going from `animation: none` back to a named animation starts a *new*
   * animation, which would make the feed rise 200ms after the morph ended.
   */
  const mounted = document.querySelectorAll<HTMLElement>(
    ".page-enter, .motion-route-enter"
  );

  for (const element of mounted) {
    element.dataset.motionSettled = "";
  }

  delete document.documentElement.dataset.vtActive;
};

/**
 * Runs a route update inside a view transition when the browser supports it.
 *
 * The flag this sets is what keeps `motion.css` from also running the route
 * rise: one navigation, one entrance animation. Without it the feed slides up
 * *while* the view transition cross-fades it, which reads as a stutter rather
 * than an entrance.
 */
const safeStartViewTransition = (callback: () => void): void => {
  if (typeof document === "undefined") {
    callback();
    return;
  }

  resetNavigationTransition();

  // Skip view transitions on compact/touch viewports, reduced motion, hidden
  // tabs, or unsupported browsers so navigation commits immediately without a
  // full-viewport snapshot stall or root `data-vt-active` restyle.
  if (!shouldUseViewTransition()) {
    // Building the next page takes a phone a few hundred milliseconds. Started
    // inside the tap, it held back the frame that answers the tap (250 ms to
    // open a post); one frame later the reader sees the press at once.
    if (isCoarsePointerDevice() && document.visibilityState !== "hidden") {
      afterNextPaint(callback);
    } else {
      callback();
    }

    return;
  }

  applyViewTransitionTier();

  const docWithVT = document as ViewTransitionCapableDocument;

  if (typeof docWithVT.startViewTransition !== "function") {
    callback();
    return;
  }

  const sequence = beginViewTransitionOwnership();
  const releaseOwnership = () => {
    window.clearTimeout(timeoutId);
    endViewTransitionOwnership(sequence);
  };
  // Set after the call so a synchronous throw is still covered by the catch.
  const timeoutId = window.setTimeout(
    releaseOwnership,
    VT_OWNERSHIP_TIMEOUT_MS
  );

  try {
    const transition = docWithVT.startViewTransition(callback);
    // A skipped transition (tab hidden mid-navigation, a newer transition)
    // rejects these even though the route update itself went through; left
    // unhandled they surfaced as uncaught errors.
    transition.ready?.catch(() => undefined);
    transition.updateCallbackDone?.catch(() => undefined);
    beginNavigationTransition(transition.finished);
    void transition.finished.finally(releaseOwnership).catch(() => undefined);
  } catch {
    releaseOwnership();
    callback();
  }
};

export default safeStartViewTransition;
