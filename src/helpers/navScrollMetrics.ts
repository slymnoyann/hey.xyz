import type { ScrollAuthorityValue } from "@/helpers/navigationScrollCoordinator";
import { BACK_NAV_START_KEY } from "@/helpers/scroll/ScrollStateRepository";

type ScrollRestoreOutcome = "success" | "jump" | "stale" | "miss" | "skipped";

export const markBackNavigationStart = (): void => {
  if (typeof performance === "undefined") {
    return;
  }

  try {
    sessionStorage.setItem(BACK_NAV_START_KEY, String(performance.now()));
  } catch {
    //
  }
};

const consumeBackNavigationLatencyMs = (): number | null => {
  if (typeof performance === "undefined") {
    return null;
  }

  try {
    const raw = sessionStorage.getItem(BACK_NAV_START_KEY);

    if (raw == null) {
      return null;
    }

    sessionStorage.removeItem(BACK_NAV_START_KEY);
    const start = Number(raw);

    if (!Number.isFinite(start)) {
      return null;
    }

    return Math.round(performance.now() - start);
  } catch {
    return null;
  }
};

export const trackBackNavigationLatency = (
  source: "layout" | "feed-anchor",
  outcome?: string
): void => {
  const ms = consumeBackNavigationLatencyMs();

  if (ms == null) {
    return;
  }

  try {
    umami.track("nav_back_latency_ms", {
      ms,
      outcome: outcome ?? null,
      source
    });
  } catch {
    //
  }
};

interface TrackRestoreResultInput {
  authority: ScrollAuthorityValue | "feed-anchor-fallback";
  latencyMs?: number | null;
  outcome: ScrollRestoreOutcome;
  source: "layout" | "feed-anchor";
  context?: Record<string, string | number | null | undefined>;
}

export const trackRestoreResult = ({
  authority,
  context,
  latencyMs,
  outcome,
  source
}: TrackRestoreResultInput): void => {
  try {
    umami.track("nav_restore_result", {
      authority,
      latency_ms: latencyMs ?? null,
      outcome,
      source,
      ...context
    });
  } catch {
    //
  }
};

export const trackCommentFromFeed = (mode: "detail" | "modal"): void => {
  try {
    umami.track("nav_comment_from_feed", { mode });
  } catch {
    //
  }
};

const FEED_TO_POST_START_KEY = "hey:nav-feed-to-post-start";

export const trackFeedToPostLatency = (slug: string): void => {
  if (typeof performance === "undefined" || !slug) {
    return;
  }

  try {
    const raw = sessionStorage.getItem(FEED_TO_POST_START_KEY);
    if (!raw) {
      return;
    }

    const parsed = JSON.parse(raw) as { slug?: string; t?: number };
    if (parsed.slug !== slug || !Number.isFinite(parsed.t)) {
      return;
    }

    sessionStorage.removeItem(FEED_TO_POST_START_KEY);
    umami.track("nav_feed_to_post_ms", {
      ms: Math.round(performance.now() - (parsed.t as number)),
      slug
    });
  } catch {
    //
  }
};

export const trackNavShellHit = (kind: "post" | "account"): void => {
  try {
    umami.track("nav_shell_hit", { kind });
  } catch {
    //
  }
};
