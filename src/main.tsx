import "@/helpers/suppressKnownDevConsoleNoise";
import { StrictMode, startTransition } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import Providers from "@/components/Common/Providers";
import { HomeFeedType } from "@/data/enums";
import { applyHardReloadScrollResetOnce } from "@/helpers/applyHardReloadScrollReset";
import { startFeedBootstrap } from "@/helpers/feedBootstrap";
import { startFollowingTimelineBootstrap } from "@/helpers/followingTimelineBootstrap";
import {
  HOME_FEED_TAB_QUERY_KEY,
  parseHomeFeedTabFromQuery
} from "@/helpers/homeFeedTabQuery";
import {
  loadNotoFontsForLocale,
  localeNeedsDeferredNotoFonts
} from "@/helpers/loadNotoFontsForLocale";
import { prefetchLandingQueries } from "@/helpers/navigation/prefetchLandingQueries";
import { prefetchRouteDataForPath } from "@/helpers/navigation/routeDataPrefetch";
import { warmGuestHomeFeedColdPath } from "@/helpers/prefetchGuestHomeFeed";
import { registerStaleAssetReload } from "@/helpers/registerStaleAssetReload";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { waitForAppStyles } from "@/helpers/waitForAppStyles";
import { waitForServerViewRoute } from "@/helpers/waitForServerViewRoute";
import { initWebVitals } from "@/helpers/webVitals";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import {
  ensureEnglishMessages,
  loadLocaleMessages
} from "@/i18n/localeRegistry";
import { primeServerResponses } from "@/indexer/apollo/primeServerResponses";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";
import "./font.css";
import "./styles.css";
import { preloadSsrLazy } from "@/helpers/ssr/ssrLazy";
import authenticatedApolloClient from "@/indexer/apollo/authenticatedClient";
import "@/ssr/ssrState";
import Routes from "./routes";

/**
 * Signed-in readers get Discover through `earlyHighlightsRankScan`, with their
 * session, so the guest bootstrap would be a wasted request. `hydrateAuthTokens`
 * reads the persisted token without mounting React.
 */
const hasStoredSession = (): boolean =>
  Boolean(hydrateAuthTokens().accessToken);

registerStaleAssetReload();
applyHardReloadScrollResetOnce();

// Field CWV after first paint; the observers are buffered so nothing is lost.
scheduleIdle(() => initWebVitals(), { delayMs: 400, timeoutMs: 3000 });

// Discover chunk warm after first paint so it does not compete with LCP.
if (window.location.pathname === "/") {
  scheduleIdle(() => warmGuestHomeFeedColdPath(), {
    delayMs: 600,
    timeoutMs: 2000
  });
}

// The first read of the page a visitor lands on starts next to the shell, like
// its code (`waitForServerViewRoute`), instead of once React has mounted it.
prefetchRouteDataForPath(window.location.pathname + window.location.search);
prefetchLandingQueries(
  authenticatedApolloClient,
  window.location.pathname,
  hasStoredSession()
);

// Start the reader's catalog in parallel with the React tree bootstrap; the
// first render waits for it (below). Other catalogs are fully translated, so
// English is only a late fallback and loads when the page is idle.
const bootLocale = getInitialLocale();
// Post embeds always render in English (third-party pages, no locale picker),
// whatever the visitor's stored locale: they need the English catalog before
// their first paint, or every label shows as its raw key.
const isPostEmbedRoute = window.location.pathname.startsWith("/embed/posts/");
const bootLocaleReady = Promise.all([
  loadLocaleMessages(bootLocale),
  isPostEmbedRoute && bootLocale !== "en" ? ensureEnglishMessages() : null
]).catch((error) => {
  console.error(`[hey] failed to load the "${bootLocale}" catalog`, error);
});
if (bootLocale !== "en") {
  scheduleIdle(() => void ensureEnglishMessages().catch(() => {}), {
    delayMs: 8000,
    timeoutMs: 4000
  });
}

// Sofia Pro + Noto Variable cover Latin/Cyrillic UI. Tamil needs a deferred
// Noto face (Windows/older Android); CJK uses the platform font stack.
if (localeNeedsDeferredNotoFonts(bootLocale)) {
  void loadNotoFontsForLocale(bootLocale);
}

const shell = document.getElementById("_hey_") as HTMLElement;
let appRoot = document.getElementById("_hey_root") as HTMLElement | null;

if (!appRoot) {
  appRoot = document.createElement("div");
  appRoot.id = "_hey_root";
  appRoot.className = "flex h-full min-h-0 flex-1 flex-col";
  shell.appendChild(appRoot);
}

// Discover data before React: the feed query overlaps the rest of the bundle
// instead of waiting behind it (see helpers/feedBootstrap).
const hasSession = hasStoredSession();
startFeedBootstrap({ hasSession });
// A link to the Following tab starts it in parallel with React, so it is not
// gated on the Timeline chunk + Apollo mount waterfall. Home itself opens on
// Discover (useHomeTabStore) and warms Following after its first posts.
if (
  hasSession &&
  window.location.pathname === "/" &&
  parseHomeFeedTabFromQuery(
    new URLSearchParams(window.location.search).get(HOME_FEED_TAB_QUERY_KEY)
  ) === HomeFeedType.FOLLOWING
) {
  startFollowingTimelineBootstrap();
}

const app = (
  <StrictMode>
    <Providers>
      <div className="flex h-full min-h-0 flex-1 flex-col">
        <Routes />
      </div>
    </Providers>
  </StrictMode>
);

/**
 * Server markup is hydrated only when the page carries a validated server
 * state (`window.__HEY_SSR_STATE__`, set by the guard after every recorded
 * assumption matched this browser) and the markup is in `#_hey_root`. The
 * Apollo cache and the locale catalog are put in the exact state the server
 * rendered from before the first client render. Every other page — today,
 * all of them — mounts with `createRoot` exactly as before.
 */
const ssrState = window.__HEY_SSR_STATE__;
const SSR_CACHE_PRIORITY_MS = 10_000;

if (ssrState && appRoot.firstElementChild) {
  const root = appRoot;

  authenticatedApolloClient.cache.restore(ssrState.apolloState);
  // The server rendered after its queries resolved (`loading: false`). A
  // `cache-and-network` query would start this render at `loading: true` and
  // pick another branch, so while the server markup hydrates the cache is
  // read first — Apollo's documented use of this switch. Lazy route chunks
  // can arrive seconds later on a slow phone, so it stays on until the first
  // interaction or 10s. Data the server did not send is still fetched. The
  // server data may be minutes old (the render service caches), so when the
  // window closes every active query that would have gone to the network
  // does now, and updates in place exactly as `cache-and-network` does.
  authenticatedApolloClient.prioritizeCacheValues = true;
  let isPrioritizingCache = true;
  const stopPrioritizingCache = () => {
    if (!isPrioritizingCache) {
      return;
    }

    isPrioritizingCache = false;
    authenticatedApolloClient.prioritizeCacheValues = false;
    for (const query of authenticatedApolloClient
      .getObservableQueries("active")
      .values()) {
      const policy = query.options.fetchPolicy;

      if (policy === "cache-and-network" || policy === "network-only") {
        void query.refetch().catch(() => {});
      }
    }
    window.removeEventListener("pointerdown", stopPrioritizingCache, true);
    window.removeEventListener("keydown", stopPrioritizingCache, true);
  };
  window.addEventListener("pointerdown", stopPrioritizingCache, true);
  window.addEventListener("keydown", stopPrioritizingCache, true);
  window.setTimeout(stopPrioritizingCache, SSR_CACHE_PRIORITY_MS);
  // Every lazy component the server rendered is loaded first (`ssrLazy`):
  // a boundary still waiting for its chunk after hydration would show its
  // fallback on the next update, which the server never showed.
  void Promise.all([
    bootLocaleReady,
    preloadSsrLazy(ssrState.lazyIds ?? [])
  ]).then(() => {
    hydrateRoot(root, app, {
      onRecoverableError: (error) => {
        // A mismatch means the server and the client disagreed; surface it.
        console.error("[hey] SSR hydration mismatch", error);
      }
    });
  });
} else {
  if (!hasSession) {
    primeServerResponses(authenticatedApolloClient.cache);
  }

  // Mount beside [data-hey-prerender] so SSR text stays until route-ready clear.
  const root = createRoot(appRoot);
  void Promise.all([
    bootLocaleReady,
    waitForAppStyles(),
    waitForServerViewRoute()
  ]).then(() => {
    // A transition renders in short slices, so the first render of the whole
    // app does not hold the main thread in one piece.
    startTransition(() => root.render(app));
  });
}
