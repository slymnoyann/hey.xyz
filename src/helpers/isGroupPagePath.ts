import { getGroupSlug } from "@/helpers/groupSlugs";

// A community segment is its address or its readable slug (`/g/crypto`).
const GROUP_PAGE_PATH =
  /^\/g\/(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})(?:\/(?:members|managers))?\/?$/i;
const GROUP_DETAIL_OVERLAY_PATH =
  /^\/g\/(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})\/?$/i;

export const isGroupPagePath = (pathname: string): boolean =>
  GROUP_PAGE_PATH.test(pathname);

/** Community profile only — not members, managers, or settings. */
export const isGroupDetailOverlayPath = (pathname: string): boolean =>
  GROUP_DETAIL_OVERLAY_PATH.test(pathname);

/** True on a community profile, members, managers, or settings for this address. */
export const isPathForGroupAddress = (
  pathname: string,
  address: string
): boolean => {
  const normalized = address.trim().toLowerCase();

  if (!normalized) {
    return false;
  }

  const path = pathname.toLowerCase();
  const slug = getGroupSlug(normalized);

  return [normalized, slug].some((segment) => {
    if (!segment) {
      return false;
    }
    const prefix = `/g/${segment}`;
    return path === prefix || path.startsWith(`${prefix}/`);
  });
};
