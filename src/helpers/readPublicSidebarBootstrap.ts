import type { PopularCommunityRow } from "@/helpers/fetchPopularCommunities";
import type { PlatformViewTotals } from "@/helpers/supabase/postViewAnalytics";
import type { GroupFragment } from "@/indexer/generated";

export const PUBLIC_SIDEBAR_TTL_MS = 300_000;

export interface PublicSidebarCommunity {
  address: string;
  cover?: string;
  icon: string;
  members?: number | null;
  name: string;
}

export interface PublicSidebarBootstrap {
  fetchedAt: number;
  platformStats: PlatformViewTotals | null;
  popularCommunities: PublicSidebarCommunity[];
}

export const isPublicSidebarFresh = (
  fetchedAt: number,
  now = Date.now()
): boolean =>
  Number.isFinite(fetchedAt) &&
  now >= fetchedAt &&
  now - fetchedAt < PUBLIC_SIDEBAR_TTL_MS;

const isCommunity = (value: unknown): value is PublicSidebarCommunity => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const row = value as PublicSidebarCommunity;

  return (
    typeof row.address === "string" &&
    row.address.startsWith("0x") &&
    typeof row.icon === "string" &&
    /^(https:\/\/|lens:\/\/|ipfs:\/\/|ar:\/\/)/.test(row.icon) &&
    typeof row.name === "string" &&
    row.name.trim() !== ""
  );
};

export const parsePublicSidebarBootstrap = (
  raw: string | null | undefined,
  now = Date.now()
): PublicSidebarBootstrap | null => {
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as PublicSidebarBootstrap;

    if (!isPublicSidebarFresh(parsed.fetchedAt, now)) {
      return null;
    }

    const stats = parsed.platformStats;
    const platformStats =
      stats &&
      typeof stats.postCount === "number" &&
      typeof stats.totalCount === "number"
        ? { postCount: stats.postCount, totalCount: stats.totalCount }
        : null;
    const popularCommunities = Array.isArray(parsed.popularCommunities)
      ? parsed.popularCommunities.filter(isCommunity)
      : [];

    if (!platformStats && popularCommunities.length === 0) {
      return null;
    }

    return {
      fetchedAt: parsed.fetchedAt,
      platformStats,
      popularCommunities
    };
  } catch {
    return null;
  }
};

export const readPublicSidebarBootstrap = (
  now = Date.now()
): PublicSidebarBootstrap | null => {
  if (typeof document === "undefined") {
    return null;
  }

  return parsePublicSidebarBootstrap(
    document.getElementById("__HEY_PUBLIC_SIDEBAR__")?.textContent,
    now
  );
};

export const toSeededPopularCommunities = (
  rows: readonly PublicSidebarCommunity[]
): PopularCommunityRow[] =>
  rows.map((row) => ({
    address: row.address,
    group: {
      address: row.address,
      metadata: {
        coverPicture: row.cover || null,
        icon: row.icon,
        name: row.name
      }
    } as GroupFragment,
    memberCount: typeof row.members === "number" ? row.members : null
  }));
