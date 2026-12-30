/**
 * Guest Discover early path: rank/order/LCP preload before the React graph.
 * Loaded as a separate module entry (see vite early-feed injection).
 */
import { startEarlyDiscoverFeed } from "@/helpers/earlyDiscoverFeed";
import { startEarlyHighlightsRankScan } from "@/helpers/earlyHighlightsRankScan";
import { startEarlyTokenRefresh } from "@/helpers/earlySession";

// First: whatever a member asks for next needs a token that still works.
startEarlyTokenRefresh();

// Guests: rank + hydrate + LCP preload. Signed-in viewers: the rank scan, then
// the first screen's posts with their session. Each start is a no-op for the
// other kind of visitor.
void startEarlyDiscoverFeed();
startEarlyHighlightsRankScan();

// Dynamic: the queries and their printer are not early-feed weight.
if (window.location.pathname.startsWith("/posts/")) {
  window.__heyEarlyPostStart = import("@/helpers/earlyPostData")
    .then(({ startEarlyPostData }) => startEarlyPostData())
    .catch(() => undefined);
}
