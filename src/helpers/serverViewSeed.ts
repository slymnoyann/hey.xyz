/**
 * Prefetched data PHP already fetched and rendered in the server view
 * (`#_hey_sv`). `src/serverView/runtime.ts` exposes it on
 * `window.__HEY_SV_SEED__` so React's first render shows the exact same
 * earnings, badges, view counts, pinned post, and cached translations with
 * zero flash on handoff.
 */

export interface ServerViewSeed {
  /** Author social payment totals in wei, keyed by lowercased 0x address. */
  e?: Record<string, string>;
  /** Active premium tiers (0..3), keyed by lowercased 0x address. */
  p?: Record<string, number>;
  /** Pinned post IDs (decimal string), keyed by lowercased 0x address. */
  pin?: Record<string, string>;
  /** Cached translations fetched by runtime.ts: locale → trimmed source → translated. */
  tr?: Record<string, Record<string, string>>;
  /** Post view counts, keyed by post id. */
  v?: Record<string, number>;
}

const getSeed = (): ServerViewSeed | null => {
  if (typeof window === "undefined") {
    return null;
  }

  const seed = (window as Window & { __HEY_SV_SEED__?: ServerViewSeed })
    .__HEY_SV_SEED__;

  return seed && typeof seed === "object" ? seed : null;
};

export const readServerViewSeededEarningsWei = (
  address: string | undefined | null
): bigint | undefined => {
  if (!address) {
    return undefined;
  }

  const raw = getSeed()?.e?.[address.trim().toLowerCase()];

  if (!raw || !/^\d+$/.test(raw)) {
    return undefined;
  }

  try {
    const wei = BigInt(raw);
    return wei > 0n ? wei : undefined;
  } catch {
    return undefined;
  }
};

export const readServerViewSeededPremiumTier = (
  address: string | undefined | null
): { expiry: bigint; tier: number } | undefined => {
  if (!address) {
    return undefined;
  }

  const tiers = getSeed()?.p;
  const key = address.trim().toLowerCase();

  if (!tiers || !(key in tiers)) {
    return undefined;
  }

  const tier = tiers[key];

  if (
    typeof tier !== "number" ||
    !Number.isInteger(tier) ||
    tier < 0 ||
    tier > 3
  ) {
    return undefined;
  }

  // PHP already verified expiry > now for tier >= 1; give React a fresh window
  // until React's normal staleTime refetches from RPC.
  const expiry = tier > 0 ? BigInt(Math.floor(Date.now() / 1000) + 300) : 0n;

  return { expiry, tier };
};

export const readServerViewSeededViewCounts = (): Record<string, number> => {
  const views = getSeed()?.v;

  if (!views) {
    return {};
  }

  const out: Record<string, number> = {};

  for (const [postId, count] of Object.entries(views)) {
    // The server knows which posts nobody has seen yet: 0 is an answer too.
    if (typeof count === "number" && Number.isFinite(count) && count >= 0) {
      out[postId] = Math.floor(count);
    }
  }

  return out;
};

export const readServerViewSeededPinnedPostId = (
  address: string | undefined | null
): bigint | undefined => {
  if (!address) {
    return undefined;
  }

  const raw = getSeed()?.pin?.[address.trim().toLowerCase()];

  if (!raw || !/^\d+$/.test(raw)) {
    return undefined;
  }

  try {
    const id = BigInt(raw);
    return id > 0n ? id : undefined;
  } catch {
    return undefined;
  }
};

export const readServerViewSeededTranslation = (
  content: string,
  locale: string
): string | null => {
  const trimmed = content.trim();

  if (!trimmed) {
    return null;
  }

  const translated = getSeed()?.tr?.[locale]?.[trimmed];

  return typeof translated === "string" && translated.trim() !== ""
    ? translated
    : null;
};
