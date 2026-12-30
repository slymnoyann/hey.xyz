import type { AccountLike } from "@/types/lensFragments";

interface ProfileRouteParams {
  address?: string;
  username?: string;
}

/**
 * Path segments arrive percent-encoded; React Router decodes its own params, so
 * the keep-alive layer that reads the pathname must too, or `/u/%F0%9F%98%80`
 * asked Lens for (and echoed in the 404) the escape sequence itself. A
 * malformed escape is kept as written instead of throwing.
 */
const decodeSegment = (segment: string): string => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

export const parseProfileRouteParams = (
  pathname: string
): ProfileRouteParams | null => {
  const accountMatch = pathname.match(/^\/account\/([^/]+)\/?$/);

  if (accountMatch?.[1]) {
    return { address: decodeSegment(accountMatch[1]) };
  }

  const usernameMatch = pathname.match(/^\/u\/([^/]+)\/?$/);

  if (usernameMatch?.[1]) {
    return { username: decodeSegment(usernameMatch[1]) };
  }

  return null;
};

/** Exact profile pages only — not `/u/:user/followers` or other nested graph routes. */
export const isProfileRoutePathname = (pathname: string): boolean =>
  parseProfileRouteParams(pathname) != null;

export type AccountGraphListKind = "followers" | "following";

export const parseAccountGraphListRoute = (
  pathname: string
): (ProfileRouteParams & { kind: AccountGraphListKind }) | null => {
  const usernameMatch = pathname.match(
    /^\/u\/([^/]+)\/(followers|following)\/?$/
  );

  if (usernameMatch?.[1] && usernameMatch[2]) {
    return {
      kind: usernameMatch[2] as AccountGraphListKind,
      username: decodeSegment(usernameMatch[1])
    };
  }

  const addressMatch = pathname.match(
    /^\/account\/([^/]+)\/(followers|following)\/?$/
  );

  if (addressMatch?.[1] && addressMatch[2]) {
    return {
      address: decodeSegment(addressMatch[1]),
      kind: addressMatch[2] as AccountGraphListKind
    };
  }

  return null;
};

export const buildAccountGraphListPath = (
  accountLink: string,
  kind: AccountGraphListKind
): string => `${accountLink.replace(/\/$/, "")}/${kind}`;

export const accountMatchesProfileRoute = (
  account: AccountLike,
  route: ProfileRouteParams
): boolean => {
  if (route.address) {
    return account.address.toLowerCase() === route.address.toLowerCase();
  }

  if (route.username) {
    return account.username?.localName === route.username;
  }

  return false;
};
