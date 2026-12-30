import {
  lazy,
  memo,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import {
  type Location,
  useLocation,
  useNavigate,
  useNavigationType
} from "react-router";
import type { Address } from "viem";
import DeferredMotionConfig from "@/components/Common/DeferredMotionConfig";
import PersistentGroupLayer from "@/components/Common/PersistentGroupLayer";
import PersistentHomeLayer, {
  MainColumnInlineOutlet
} from "@/components/Common/PersistentHomeLayer";
import PersistentPostLayer from "@/components/Common/PersistentPostLayer";
import PersistentProfileLayer from "@/components/Common/PersistentProfileLayer";
import {
  preloadWeb3Provider,
  useWeb3Ready
} from "@/components/Common/Providers/DeferredWeb3Provider";
import SilentSuspense from "@/components/Common/SilentSuspense";
import GuestAuthBottomBar from "@/components/Shared/GuestAuthBottomBar";
import {
  LAYOUT_FIXED_NAV_SKELETON_CLASS,
  LAYOUT_MAIN_COLUMN_CLASS,
  LAYOUT_NAV_SPACER_CLASS,
  LAYOUT_SHELL_CLASS,
  MOBILE_CHROME_DOCK_CLASS,
  mainColumnMobileBottomPaddingClass
} from "@/components/Shared/layoutShell";
import ReelsOpenShell from "@/components/Shared/MediaLightbox/ReelsOpenShell";
import Navbar from "@/components/Shared/Navbar";
import NavigationProgress from "@/components/Shared/NavigationProgress";
import SkipToMainLink from "@/components/Shared/SkipToMainLink";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import { DetailOverlayScrollRefProvider } from "@/context/DetailOverlayScrollRefContext";
import { MainColumnScrollRefProvider } from "@/context/MainColumnScrollRefContext";
import { MESSAGES_ENABLED } from "@/data/features";
import { applyHardReloadScrollResetOnce } from "@/helpers/applyHardReloadScrollReset";
import cx from "@/helpers/cx";
import { endHeySession } from "@/helpers/endHeySession";
import { setFeedVideoOverlaySuspended } from "@/helpers/feedVideoPlaybackCoordinator";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import { hapticSelection } from "@/helpers/haptics";
import { resetHeyRouteLcpSettled } from "@/helpers/heyRouteLcp";
import {
  isPhone,
  listenForInstallPrompt,
  registerInstalledAppWorker
} from "@/helpers/installPrompt";
import { isCrawler } from "@/helpers/isCrawler";
import { isGroupDetailOverlayPath } from "@/helpers/isGroupPagePath";
import { withToast } from "@/helpers/lazyToast";
import { retryingImport } from "@/helpers/lazyWithRetry";
import { consumeLoggedOutNotice } from "@/helpers/loggedOutNotice";
import { subscribeMainColumnScrollRaf } from "@/helpers/mainColumnScrollRafCoordinator";
import {
  MOBILE_MAX_WIDTH_QUERY,
  TABLET_MIN_WIDTH_QUERY
} from "@/helpers/mobileFeedPerformance";
import { resolveDetailOverlayPortContent } from "@/helpers/navigation/detailOverlayScrollPort";
import {
  isHomeRoutePath,
  isPostDetailOverlayPath
} from "@/helpers/navigation/homeKeepAlivePaths";
import { leaveLandingPage } from "@/helpers/navigation/landing";
import { waitForTransitionFinished } from "@/helpers/navigation/navigationLifecycle";
import {
  consumePostOverlayScrollTop,
  rememberPostOverlayScrollTop,
  shouldActivatePostKeepAlive
} from "@/helpers/navigation/postKeepAlivePaths";
import { isProfileRoutePath } from "@/helpers/navigation/profileKeepAlivePaths";
import {
  isFeedTabChange,
  layoutScrollKey,
  resolveLayoutScrollAuthority,
  ScrollAuthority,
  shouldUseProfileScrollReset,
  trackScrollAuthority
} from "@/helpers/navigationScrollCoordinator";
import {
  markBackNavigationStart,
  trackBackNavigationLatency,
  trackRestoreResult
} from "@/helpers/navScrollMetrics";
import { armNotificationAudioUnlock } from "@/helpers/notifications/playNotificationChime";
import {
  dismissHeySessionOfflineToast,
  notifyHeySessionOffline
} from "@/helpers/notifyHeySessionOffline";
import { onFirstInteraction } from "@/helpers/onFirstInteraction";
import { isHardReload } from "@/helpers/readNavigationType";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { restoreScrollPosition } from "@/helpers/scroll/restoreScrollPosition";
import { ScrollStateRepository } from "@/helpers/scroll/ScrollStateRepository";
import { isServerViewOnScreen } from "@/helpers/serverViewLayer";
import { shouldEndHeySession } from "@/helpers/sessionAuthError";
import {
  setSignlessReadiness,
  settleSignlessSetup,
  useSignlessSetupStore
} from "@/helpers/signless/signlessSetupPrompt";
import { SURFACE_CANVAS_CLASS } from "@/helpers/surfaceLayers";
import { useMediaQuery } from "@/hooks/browserHooks";
import useInteractivePopGesture from "@/hooks/useInteractivePopGesture";
import useLinkIntentPrefetch from "@/hooks/useLinkIntentPrefetch";
import { useLocale } from "@/hooks/useLocale";
import useMainScrollIdleDetector from "@/hooks/useMainScrollIdleDetector";
import usePageSlide from "@/hooks/usePageSlide";
import useSignlessSessionHealth from "@/hooks/useSignlessSessionHealth";
import { useMeQuery } from "@/indexer/generated";
import { useBlockAlertStore } from "@/store/non-persisted/alert/useBlockAlertStore";
import { useDeletePostAlertStore } from "@/store/non-persisted/alert/useDeletePostAlertStore";
import { useLeaveGroupAlertStore } from "@/store/non-persisted/alert/useLeaveGroupAlertStore";
import { useMuteAlertStore } from "@/store/non-persisted/alert/useMuteAlertStore";
import { useUnfollowAlertStore } from "@/store/non-persisted/alert/useUnfollowAlertStore";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useFundModalStore } from "@/store/non-persisted/modal/useFundModalStore";
import { useGiftPremiumModalStore } from "@/store/non-persisted/modal/useGiftPremiumModalStore";
import { useMobileDrawerModalStore } from "@/store/non-persisted/modal/useMobileDrawerModalStore";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePremiumCheckoutModalStore } from "@/store/non-persisted/modal/usePremiumCheckoutModalStore";
import { useTipModalStore } from "@/store/non-persisted/modal/useTipModalStore";
import { useMediaLightboxStore } from "@/store/non-persisted/useMediaLightboxStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";
import { setSignlessEnabledForAccount } from "@/store/persisted/useSignlessPreferencesStore";
import ReloadTabsWatcher from "./ReloadTabsWatcher";

const GlobalModals = lazy(() =>
  retryingImport(() => import("@/components/Shared/GlobalModals"))
);
const GlobalAlerts = lazy(() =>
  retryingImport(() => import("@/components/Shared/GlobalAlerts"))
);
const NewPostFloatingAction = lazy(() =>
  retryingImport(() => import("@/components/Composer/NewPostFloatingAction"))
);
const MobileDrawerMenu = lazy(() =>
  retryingImport(() => import("@/components/Shared/Navbar/MobileDrawerMenu"))
);
const BottomNavigation = lazy(() =>
  firstScreenModule("BottomNavigation", () =>
    retryingImport(() => import("@/components/Shared/Navbar/BottomNavigation"))
  )
);
const NotificationBootstrap = lazy(() =>
  retryingImport(() => import("@/components/Common/NotificationBootstrap"))
);
const WebPushBootstrap = lazy(() =>
  retryingImport(() => import("@/components/Common/WebPushBootstrap"))
);
const ChatInboxPresence = lazy(() =>
  retryingImport(() => import("@/components/Messages/ChatInboxPresence"))
);
const WebPushOptInBanner = lazy(() =>
  retryingImport(() => import("@/components/Shared/WebPushOptInBanner"))
);
const InstallAppGate = lazy(() =>
  retryingImport(() => import("@/components/Shared/InstallApp/InstallAppGate"))
);
const PublishSuccessBanner = lazy(() =>
  retryingImport(() => import("@/components/Shared/PublishSuccessBanner"))
);
const ReelsMediaLightbox = lazy(() =>
  retryingImport(
    () => import("@/components/Shared/MediaLightbox/ReelsMediaLightbox")
  )
);
const SignlessRequiredGate = lazy(() =>
  retryingImport(
    () => import("@/components/Shared/Signless/SignlessRequiredGate")
  )
);
const ResumePendingSocialPaymentFeesBootstrap = lazy(() =>
  retryingImport(
    () => import("@/components/Common/ResumePendingSocialPaymentFeesBootstrap")
  )
);
const DeferredToaster = lazy(() =>
  retryingImport(() => import("@/components/Common/DeferredToaster"))
);
const DeferredLayoutSideEffects = lazy(() =>
  retryingImport(() => import("@/components/Common/DeferredLayoutSideEffects"))
);
const SnowfallOverlay = lazy(() =>
  retryingImport(() => import("@/components/Common/SnowfallOverlay"))
);

/**
 * True for good once `isNeeded` has been. A dialog opened before its host's
 * idle slot would otherwise take the host with it as it closes, and vanish.
 */
const useMountOnce = (isNeeded: boolean): boolean => {
  const [wasNeeded, setWasNeeded] = useState(isNeeded);

  if (isNeeded && !wasNeeded) {
    setWasNeeded(true);
  }

  return isNeeded || wasNeeded;
};

const GlobalModalsGate = memo(
  ({ deferNonCriticalChrome }: { deferNonCriticalChrome: boolean }) => {
    const { showAuthModal } = useAuthModalStore();
    const { show: showNewPostModal } = useNewPostModalStore();
    const { showFundModal } = useFundModalStore();
    const { showTipModal } = useTipModalStore();
    const { showGiftPremiumModal } = useGiftPremiumModalStore();
    const { showPremiumCheckoutModal } = usePremiumCheckoutModalStore();
    const isMounted = useMountOnce(
      deferNonCriticalChrome ||
        showAuthModal ||
        showNewPostModal ||
        showFundModal ||
        showTipModal ||
        showGiftPremiumModal ||
        showPremiumCheckoutModal
    );

    if (!isMounted) {
      return null;
    }

    return (
      <SilentSuspense>
        <GlobalModals />
      </SilentSuspense>
    );
  }
);

const GlobalAlertsGate = memo(
  ({ deferNonCriticalChrome }: { deferNonCriticalChrome: boolean }) => {
    const { showMuteOrUnmuteAlert } = useMuteAlertStore();
    const { showBlockOrUnblockAlert } = useBlockAlertStore();
    const { showPostDeleteAlert } = useDeletePostAlertStore();
    const { showUnfollowAlert } = useUnfollowAlertStore();
    const { showLeaveGroupAlert } = useLeaveGroupAlertStore();
    const isMounted = useMountOnce(
      deferNonCriticalChrome ||
        showMuteOrUnmuteAlert ||
        showBlockOrUnblockAlert ||
        showPostDeleteAlert ||
        showUnfollowAlert ||
        showLeaveGroupAlert
    );

    if (!isMounted) {
      return null;
    }

    return (
      <SilentSuspense>
        <GlobalAlerts />
      </SilentSuspense>
    );
  }
);

const MobileDrawerGate = memo(
  ({ deferNonCriticalChrome }: { deferNonCriticalChrome: boolean }) => {
    const { show: showMobileDrawer } = useMobileDrawerModalStore();
    const isMounted = useMountOnce(deferNonCriticalChrome || showMobileDrawer);

    if (!isMounted) {
      return null;
    }

    return (
      <SilentSuspense>
        <MobileDrawerMenu />
      </SilentSuspense>
    );
  }
);

const DesktopNavbarLayer = memo(() => {
  const isDesktopRailVisible = useMediaQuery(TABLET_MIN_WIDTH_QUERY);

  if (!isDesktopRailVisible) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-chrome hidden h-dvh md:block">
      <div
        className={cx(
          LAYOUT_SHELL_CLASS,
          "pointer-events-none h-full items-start"
        )}
      >
        <Navbar />
        <div
          aria-hidden
          className={cx(LAYOUT_FIXED_NAV_SKELETON_CLASS, "invisible")}
        />
      </div>
    </div>
  );
});

const Layout = () => {
  const location = useLocation();
  const heyRouteLcpPathRef = useRef(location.pathname);
  if (heyRouteLcpPathRef.current !== location.pathname) {
    heyRouteLcpPathRef.current = location.pathname;
    // While rendering: the page below asks for it in this same render.
    leaveLandingPage();
    resetHeyRouteLcpSettled({ notify: false });
  }
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const { t } = useLocale();
  const mainColumnScrollRef = useRef<HTMLDivElement>(null);
  const detailOverlayScrollRef = useRef<HTMLDivElement>(null);
  const isProfileRoute = isProfileRoutePath(location.pathname);
  const isPostRoute = isPostDetailOverlayPath(location.pathname);
  const isGroupRoute = isGroupDetailOverlayPath(location.pathname);
  const detailOverlayPort = resolveDetailOverlayPortContent(location.pathname);
  const keepPostUnderProfileOverlay =
    detailOverlayPort === "profile" &&
    shouldActivatePostKeepAlive(location.pathname);
  const showPostOverlayPort =
    detailOverlayPort === "post" || keepPostUnderProfileOverlay;
  const prevDetailOverlayPortRef = useRef(detailOverlayPort);
  const showMainColumnInlineOutlet =
    !isHomeRoutePath(location.pathname) &&
    !isProfileRoute &&
    !isPostRoute &&
    !isGroupRoute;
  const layoutScrollByKeyRef = useRef(new Map<string, number>());
  const scrollKey = layoutScrollKey(location);
  const activeLayoutScrollKeyRef = useRef<string | null>(scrollKey);
  const prevLayoutLocationKeyRef = useRef(location.key);
  const { currentAccount, setCurrentAccount } = useAccountStore();
  const isWeb3Ready = useWeb3Ready();
  const { accessToken } = hydrateAuthTokens();
  const [deferNonCriticalChrome, setDeferNonCriticalChrome] = useState(false);
  // Behind the server's page the menu is part of the first render: that page
  // already shows one, and stays until this one is there.
  const [mountPhoneNavigation, setMountPhoneNavigation] = useState(
    () => isServerViewOnScreen() && isPhone()
  );
  const shouldMountWebPush = Boolean(currentAccount) && deferNonCriticalChrome;
  const { setShowAuthModal } = useAuthModalStore();
  const isMediaLightboxOpen = useMediaLightboxStore().isOpen;

  // Manual logout reloads the page, so the confirmation is delivered here, on
  // the fresh document, and the sign-in dialog is dismissed rather than thrown
  // back at someone who just chose to leave.
  useEffect(() => {
    if (!consumeLoggedOutNotice()) {
      return;
    }

    setShowAuthModal(false);
    const message = t("guest.loggedOut");
    withToast((toast) => {
      toast.success(message, { id: "hey-logged-out" });
    });
  }, [setShowAuthModal, t]);

  const handleOverlayPop = useCallback(() => {
    hapticSelection();
    navigate(-1);
  }, [navigate]);

  const { edgeHandlers } = useInteractivePopGesture({
    enabled: Boolean(detailOverlayPort),
    onPop: handleOverlayPop,
    overlayRef: detailOverlayScrollRef,
    underRef: mainColumnScrollRef
  });

  usePageSlide({
    overlayPort: detailOverlayPort,
    overlayRef: detailOverlayScrollRef,
    underRef: mainColumnScrollRef
  });

  useLayoutEffect(() => {
    setFeedVideoOverlaySuspended(isMediaLightboxOpen);
  }, [isMediaLightboxOpen]);

  if (prevLayoutLocationKeyRef.current !== location.key) {
    activeLayoutScrollKeyRef.current = null;
    prevLayoutLocationKeyRef.current = location.key;
  }

  useMainScrollIdleDetector(mainColumnScrollRef);
  useLinkIntentPrefetch();

  useLayoutEffect(() => {
    const previousPort = prevDetailOverlayPortRef.current;
    prevDetailOverlayPortRef.current = detailOverlayPort;
    const overlayEl = detailOverlayScrollRef.current;

    if (!overlayEl) {
      return;
    }

    if (previousPort === "post" && detailOverlayPort === "profile") {
      rememberPostOverlayScrollTop(overlayEl.scrollTop);
      return;
    }

    if (previousPort === "profile" && detailOverlayPort === "post") {
      const saved = consumePostOverlayScrollTop();

      if (saved == null) {
        return;
      }

      overlayEl.scrollTop = saved;
    }
  }, [detailOverlayPort]);

  useLayoutEffect(() => {
    const key = scrollKey;
    activeLayoutScrollKeyRef.current = key;

    // A page over the feed scrolls in a box of its own, gone once the reader
    // follows a link out of it. The column under it holds the feed's offset, and
    // saved for that page it put a post at its very end on the way back.
    const overlayEl = detailOverlayPort ? detailOverlayScrollRef.current : null;

    if (overlayEl) {
      const keepOverlayTop = () => {
        layoutScrollByKeyRef.current.set(key, overlayEl.scrollTop);
      };
      overlayEl.addEventListener("scroll", keepOverlayTop, { passive: true });

      return () => {
        activeLayoutScrollKeyRef.current = null;
        overlayEl.removeEventListener("scroll", keepOverlayTop);
        ScrollStateRepository.write(
          "layout",
          key,
          String(layoutScrollByKeyRef.current.get(key) ?? 0)
        );
      };
    }

    const syncLayoutScrollSnapshot = (knownTop?: number): void => {
      if (activeLayoutScrollKeyRef.current !== key) {
        return;
      }

      const el = mainColumnScrollRef.current;
      const top = knownTop ?? el?.scrollTop ?? window.scrollY;
      layoutScrollByKeyRef.current.set(key, top);
    };

    // Next frame: reading scrollTop here forced a full layout per navigation.
    // Left before that, the cleanup reads it instead. Called without arguments:
    // a frame hands over the time in ms, and that was saved as the offset, so a
    // page never scrolled came back thousands of pixels down.
    const frame = requestAnimationFrame(() => syncLayoutScrollSnapshot());

    const el = mainColumnScrollRef.current;
    const unsubscribe =
      el != null
        ? // The coordinator hands over the offset it already read (a cached
          // one on subscribe): reading scrollTop again here forced a full
          // layout in the middle of the commit (136 ms on a cold profile).
          subscribeMainColumnScrollRaf(el, (scrollTop) => {
            syncLayoutScrollSnapshot(scrollTop);
          })
        : null;

    return () => {
      cancelAnimationFrame(frame);
      activeLayoutScrollKeyRef.current = null;
      unsubscribe?.();

      const snapshot = layoutScrollByKeyRef.current.get(key);

      if (snapshot !== undefined) {
        ScrollStateRepository.write("layout", key, String(snapshot));
        return;
      }

      const top = el?.scrollTop ?? window.scrollY;
      ScrollStateRepository.write("layout", key, String(top));
    };
  }, [detailOverlayPort, scrollKey]);

  useLayoutEffect(() => {
    if (!isHardReload()) {
      return;
    }

    applyHardReloadScrollResetOnce();

    const el = mainColumnScrollRef.current;

    if (el) {
      el.scrollTop = 0;
    } else {
      window.scrollTo(0, 0);
    }
  }, []);

  // The address the effects below last placed the page for.
  const placedForRef = useRef<Pick<Location, "pathname" | "search"> | null>(
    null
  );

  useLayoutEffect(() => {
    let cancelled = false;
    let cancelRestore: (() => void) | undefined;
    let latencyOuterRaf = 0;
    let latencyInnerRaf = 0;

    const scrollMainToTop = (): void => {
      const el = mainColumnScrollRef.current;

      if (el) {
        el.scrollTop = 0;
      } else {
        window.scrollTo(0, 0);
      }
    };

    const scrollMainToTopAfterLayout = (): (() => void) => {
      scrollMainToTop();

      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(scrollMainToTop);
      });

      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    };

    const runScrollOrchestration = async (): Promise<void> => {
      const authority = resolveLayoutScrollAuthority({
        isTabChange: isFeedTabChange(
          placedForRef.current,
          location,
          navigationType
        ),
        navigationType,
        pathname: location.pathname
      });

      trackScrollAuthority(authority);

      // The overlay's own column is reset by the effect below.
      if (
        authority === ScrollAuthority.FEED_ANCHOR ||
        authority === ScrollAuthority.OVERLAY_PRESERVE ||
        authority === ScrollAuthority.TAB_PLACE
      ) {
        return;
      }

      // PUSH/reset: zero scroll before the view-transition "new" frame paints,
      // otherwise the post page briefly inherits the feed scrollTop and snaps.
      if (authority === ScrollAuthority.LAYOUT_RESET) {
        if (shouldUseProfileScrollReset(location.pathname, navigationType)) {
          cancelRestore = scrollMainToTopAfterLayout();
        } else {
          scrollMainToTop();
        }

        return;
      }

      await waitForTransitionFinished();

      if (cancelled) {
        return;
      }

      if (navigationType === "POP") {
        markBackNavigationStart();
      }

      const saved = ScrollStateRepository.read("layout", scrollKey);
      const top = saved == null ? Number.NaN : Number(saved);
      const finish = (outcome: "miss" | "success"): void => {
        trackRestoreResult({ authority, outcome, source: "layout" });
        trackBackNavigationLatency("layout", outcome);
      };

      if (Number.isNaN(top)) {
        finish("miss");
        return;
      }

      cancelRestore = restoreScrollPosition(
        detailOverlayScrollRef.current ?? mainColumnScrollRef.current,
        top
      );
      latencyOuterRaf = requestAnimationFrame(() => {
        latencyInnerRaf = requestAnimationFrame(() => finish("success"));
      });
    };

    void runScrollOrchestration();

    return () => {
      cancelled = true;
      cancelAnimationFrame(latencyOuterRaf);
      cancelAnimationFrame(latencyInnerRaf);
      cancelRestore?.();
    };
  }, [location.pathname, location.search, navigationType, scrollKey]);

  // A port that has just mounted is at its top already. Writing that forced a
  // layout of the new page inside the tap that opened it (~40 ms on a phone).
  const knownOverlayRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const overlayEl = detailOverlayScrollRef.current;
    const isNewOverlay = overlayEl !== knownOverlayRef.current;
    knownOverlayRef.current = overlayEl;

    if (
      !overlayEl ||
      isNewOverlay ||
      navigationType === "POP" ||
      isFeedTabChange(placedForRef.current, location, navigationType)
    ) {
      return;
    }

    overlayEl.scrollTop = 0;
  }, [detailOverlayPort, location, navigationType]);

  // Last of the three: the two above compare against the previous address.
  useLayoutEffect(() => {
    placedForRef.current = {
      pathname: location.pathname,
      search: location.search
    };
  }, [location.pathname, location.search]);

  const skipMeQuery = !accessToken;

  const { data, error, loading, refetch } = useMeQuery({
    errorPolicy: "all",
    skip: skipMeQuery
  });

  const loggedInAccountAddress = data?.me?.loggedInAs?.account?.address as
    | `0x${string}`
    | undefined;
  const isAccountOwner = data?.me?.loggedInAs?.__typename === "AccountOwned";
  const isSignlessOnLens = data?.me?.isSignless ?? false;
  const skipSignlessHealth = skipMeQuery || loading || !data?.me;
  const {
    isHealthy: isSignlessSessionHealthy,
    isRepairMode: isSignlessRepairMode,
    recheckHealth,
    requiresSignlessGate
  } = useSignlessSessionHealth(
    loggedInAccountAddress,
    isSignlessOnLens,
    skipSignlessHealth
  );
  useLayoutEffect(() => {
    if (skipMeQuery) {
      return;
    }
    const account = data?.me.loggedInAs?.account;
    if (!account) {
      return;
    }
    setCurrentAccount(account);
  }, [data, setCurrentAccount, skipMeQuery]);

  useEffect(() => {
    if (skipMeQuery || !loggedInAccountAddress) {
      return;
    }

    if (isSignlessOnLens && isSignlessSessionHealthy === true) {
      setSignlessEnabledForAccount(loggedInAccountAddress, true);
      return;
    }

    if (isSignlessSessionHealthy === false) {
      setSignlessEnabledForAccount(loggedInAccountAddress, false);
    }
  }, [
    isSignlessOnLens,
    isSignlessSessionHealthy,
    loggedInAccountAddress,
    skipMeQuery
  ]);

  useEffect(() => {
    if (skipMeQuery || !error) {
      return;
    }

    if (shouldEndHeySession(error)) {
      // Signing out re-renders Layout as guest. Reloading here destroyed the
      // "session expired" toast before it could be read and looked like a
      // spontaneous page refresh.
      endHeySession({ reloadTabs: false });
      return;
    }

    notifyHeySessionOffline();
  }, [error, skipMeQuery]);

  useEffect(() => {
    if (skipMeQuery) {
      return;
    }

    const handleOnline = () => {
      dismissHeySessionOfflineToast();
      if (error && !shouldEndHeySession(error)) {
        refetch();
      }
    };

    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [error, refetch, skipMeQuery]);

  useEffect(() => {
    if (!error) {
      dismissHeySessionOfflineToast();
    }
  }, [error]);

  useEffect(() => {
    // Crawlers get the page content only: toasts, snowfall, install prompt,
    // notifications and the modal hosts would spend their resource budget
    // (see isCrawler). Dialogs a crawler opens still mount on demand.
    if (isCrawler()) {
      return;
    }

    // None of it is on screen: it mounts in slices between frames.
    const showChrome = () =>
      startTransition(() => setDeferNonCriticalChrome(true));

    if (accessToken) {
      return scheduleIdle(showChrome, {
        delayMs: 2500,
        timeoutMs: 1000
      });
    }

    // A guest who only reads needs none of it: the dialogs' ~40 files took the
    // line from the feed's pictures. They follow the first touch, key or scroll
    // (a dialog that very tap opens mounts by itself); otherwise they wait.
    return onFirstInteraction(showChrome, {
      fallbackMs: 8000
    });
  }, [accessToken]);

  useEffect(() => {
    // The bottom bar is how a phone gets anywhere. It used to wait with the
    // non-critical chrome (2.5s, longer on a busy phone) behind an invisible
    // dock, so taps on it did nothing while desktop's rail was live at once.
    // Its chunk is ~2 KB and its data is already read by the rail, so mount
    // it right after first paint below `md`, where it is the only nav.
    if (!window.matchMedia(MOBILE_MAX_WIDTH_QUERY).matches) {
      return;
    }

    return scheduleIdle(() => setMountPhoneNavigation(true), {
      timeoutMs: 300
    });
  }, []);

  useEffect(() => listenForInstallPrompt(), []);
  useEffect(() => registerInstalledAppWorker(), []);

  useEffect(() => {
    // Unlock audio on early taps so lazy NotificationBootstrap can chime later.
    // Guests get no notifications, so their taps never pay for it.
    return accessToken ? armNotificationAudioUnlock() : undefined;
  }, [accessToken]);

  const shouldResumePendingFees =
    !skipMeQuery &&
    !requiresSignlessGate &&
    isSignlessSessionHealthy === true &&
    Boolean(loggedInAccountAddress);

  // Silent posting is set up when an action first needs it, not at sign-in:
  // keep the readiness the Apollo signless link reads current.
  useEffect(() => {
    if (skipMeQuery || !loggedInAccountAddress) {
      setSignlessReadiness({
        canEnable: false,
        isReady: null,
        isRepair: false
      });
      return;
    }

    setSignlessReadiness({
      accountAddress: loggedInAccountAddress,
      canEnable: isAccountOwner,
      isReady: skipSignlessHealth
        ? null
        : isSignlessOnLens
          ? isSignlessSessionHealthy
          : false,
      isRepair: isSignlessRepairMode
    });
  }, [
    isAccountOwner,
    isSignlessOnLens,
    isSignlessRepairMode,
    isSignlessSessionHealthy,
    loggedInAccountAddress,
    skipMeQuery,
    skipSignlessHealth
  ]);

  const { request: signlessSetupRequest } = useSignlessSetupStore();

  useEffect(() => {
    if (!signlessSetupRequest || isWeb3Ready) {
      return;
    }

    void preloadWeb3Provider();
  }, [isWeb3Ready, signlessSetupRequest]);

  // Pending-fee resume needs the full wagmi config. Warm it when eligible
  // without mounting the bootstrap before WagmiProvider exists.
  useEffect(() => {
    if (!shouldResumePendingFees || isWeb3Ready) {
      return;
    }

    void preloadWeb3Provider();
  }, [isWeb3Ready, shouldResumePendingFees]);

  const deferredChrome = deferNonCriticalChrome ? (
    <SilentSuspense>
      <DeferredToaster />
      <DeferredLayoutSideEffects />
    </SilentSuspense>
  ) : null;

  return (
    <DeferredMotionConfig>
      <SkipToMainLink />
      <NavigationProgress />
      {deferredChrome}
      <GlobalModalsGate deferNonCriticalChrome={deferNonCriticalChrome} />
      <GlobalAlertsGate deferNonCriticalChrome={deferNonCriticalChrome} />
      {shouldResumePendingFees && loggedInAccountAddress && isWeb3Ready ? (
        <SilentSuspense>
          <ResumePendingSocialPaymentFeesBootstrap
            enabled={shouldResumePendingFees}
            lensAccountAddress={loggedInAccountAddress}
          />
        </SilentSuspense>
      ) : null}
      <DialogPresence>
        {signlessSetupRequest && isWeb3Ready ? (
          <SilentSuspense>
            <SignlessRequiredGate
              accountAddress={signlessSetupRequest.accountAddress as Address}
              canEnableSignless
              isRepairMode={signlessSetupRequest.isRepair}
              onDismiss={() => settleSignlessSetup("dismissed")}
              onEnabled={() => {
                settleSignlessSetup("enabled");
                void refetch();
                recheckHealth({ optimistic: true });
              }}
            />
          </SilentSuspense>
        ) : null}
      </DialogPresence>
      <ReloadTabsWatcher />
      {deferNonCriticalChrome && !isMediaLightboxOpen ? (
        <SilentSuspense>
          <SnowfallOverlay />
        </SilentSuspense>
      ) : null}
      {deferNonCriticalChrome ? (
        <SilentSuspense>
          <NotificationBootstrap />
        </SilentSuspense>
      ) : null}
      {deferNonCriticalChrome && isPhone() ? (
        <SilentSuspense>
          <InstallAppGate />
        </SilentSuspense>
      ) : null}
      {shouldMountWebPush ? (
        <>
          <SilentSuspense>
            <WebPushBootstrap />
          </SilentSuspense>
          {MESSAGES_ENABLED ? (
            <SilentSuspense>
              <ChatInboxPresence />
            </SilentSuspense>
          ) : null}
          <SilentSuspense>
            <WebPushOptInBanner />
          </SilentSuspense>
        </>
      ) : null}
      {currentAccount ? (
        <SilentSuspense>
          <PublishSuccessBanner />
        </SilentSuspense>
      ) : null}
      {isMediaLightboxOpen ? <ReelsOpenShell /> : null}
      {isMediaLightboxOpen ? (
        <SilentSuspense>
          <ReelsMediaLightbox />
        </SilentSuspense>
      ) : null}
      <MainColumnScrollRefProvider value={mainColumnScrollRef}>
        <div className="relative flex min-h-0 w-full flex-1 flex-col">
          <div
            aria-hidden
            className="pointer-events-none fixed inset-y-0 left-0 z-base hidden w-[max(0px,calc((100vw-90rem)/2))] bg-gradient-to-r from-surface-inset via-surface-canvas/40 to-transparent min-[1440px]:block dark:from-surface-canvas dark:via-surface-canvas/60"
          />
          <div
            aria-hidden
            className="pointer-events-none fixed inset-y-0 right-0 z-base hidden w-[max(0px,calc((100vw-90rem)/2))] bg-gradient-to-l from-surface-inset via-surface-canvas/40 to-transparent min-[1440px]:block dark:from-surface-canvas dark:via-surface-canvas/60"
          />
          <DesktopNavbarLayer />
          <div
            className={cx(
              // `relative` anchors the feed|sidebar rail to the home shell box
              // (incl. scrollbar-gutter). Detail overlays stay a sibling below —
              // nesting them here made feed→post cover fail (home bleed + blank).
              "main-scroll-column relative min-h-0 w-full flex-1 overflow-x-hidden md:block",
              detailOverlayPort
                ? "isolate z-base overflow-hidden"
                : "overflow-y-auto md:[scrollbar-gutter:stable]",
              mainColumnMobileBottomPaddingClass(!accessToken),
              SURFACE_CANVAS_CLASS
            )}
            ref={mainColumnScrollRef}
          >
            <div className={cx(LAYOUT_SHELL_CLASS, "min-h-full")}>
              <div aria-hidden className={LAYOUT_NAV_SPACER_CLASS} />
              <div className={cx(LAYOUT_MAIN_COLUMN_CLASS, "min-h-full")}>
                <div className="relative min-h-full w-full">
                  <PersistentHomeLayer />
                  <PersistentProfileLayer />
                  <PersistentPostLayer />
                  <PersistentGroupLayer />
                  {showMainColumnInlineOutlet ? (
                    <MainColumnInlineOutlet />
                  ) : null}
                </div>
              </div>
            </div>
          </div>
          {detailOverlayPort ? (
            <DetailOverlayScrollRefProvider value={detailOverlayScrollRef}>
              {/* Full-width overlay (post/profile): own PageLayout sidebar — same
                  trailing rail as home. Keep-alive under main-scroll stays for scroll. */}
              <div
                className={cx(
                  // Above sticky feed chrome (z-sticky); below fixed Navbar (z-chrome).
                  "absolute inset-0 z-anchored overflow-y-auto overflow-x-hidden overscroll-y-contain overscroll-x-none [contain:layout_style] [overflow-anchor:none] md:[scrollbar-gutter:stable]",
                  // Sideways belongs to the swipe from the edge: without this
                  // the browser took every such touch for itself at its first
                  // move, and the page never followed the finger.
                  "touch-pan-y touch-pinch-zoom",
                  mainColumnMobileBottomPaddingClass(!accessToken),
                  SURFACE_CANVAS_CLASS
                )}
                data-detail-overlay-port={detailOverlayPort}
                ref={detailOverlayScrollRef}
                {...edgeHandlers}
              >
                <div className={cx(LAYOUT_SHELL_CLASS, "min-h-full")}>
                  <div aria-hidden className={LAYOUT_NAV_SPACER_CLASS} />
                  <div className={cx(LAYOUT_MAIN_COLUMN_CLASS, "min-h-full")}>
                    {showPostOverlayPort ? (
                      <PersistentPostLayer forceOverlayPort />
                    ) : null}
                    {detailOverlayPort === "group" ? (
                      <PersistentGroupLayer forceOverlayPort />
                    ) : detailOverlayPort === "profile" ? (
                      <PersistentProfileLayer forceOverlayPort />
                    ) : null}
                  </div>
                </div>
              </div>
            </DetailOverlayScrollRefProvider>
          ) : null}
          <div
            aria-hidden
            className={MOBILE_CHROME_DOCK_CLASS}
            data-hey-chrome-dock=""
          />
          <GuestAuthBottomBar />
          {deferNonCriticalChrome || mountPhoneNavigation ? (
            <>
              <SilentSuspense>
                <BottomNavigation />
              </SilentSuspense>
              <SilentSuspense>
                <NewPostFloatingAction />
              </SilentSuspense>
            </>
          ) : null}
          {/* A tap on the menu trigger before idle used to open the drawer
              seconds later, on its own; now the tap itself mounts it. */}
          <MobileDrawerGate deferNonCriticalChrome={deferNonCriticalChrome} />
        </div>
      </MainColumnScrollRefProvider>
    </DeferredMotionConfig>
  );
};

export default memo(Layout);
