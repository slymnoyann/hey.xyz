import blockedPostApps from "@/data/blockedPostApps.json";

interface PublicationWithOptionalApp {
  app?: null | {
    address?: null | string;
  };
}

/**
 * Lens apps whose posts answer 404 for every reader.
 *
 * The list lives in `src/data/blockedPostApps.json`: this module covers an
 * in-app navigation and the embed player, `public/og/post.php` returns the
 * real 404 to a crawler (no image, title or JSON-LD) and
 * `public/og/heyUnfurl.inc.php` refuses a link preview. PHP cannot read `src/`
 * once deployed, so it keeps a mirror in `public/og/blockedPostApps.inc.php`;
 * `blockedPostApps.test.ts` fails when the two drift. Feeds need no check:
 * they already show only posts published through Hey.
 */
const BLOCKED_POST_APPS = new Set(
  blockedPostApps.blockedPostApps.map((app) => app.address.toLowerCase())
);

export const isBlockedPostApp = (address: null | string | undefined): boolean =>
  typeof address === "string" &&
  address.length > 0 &&
  BLOCKED_POST_APPS.has(address.trim().toLowerCase());

export const isPostFromBlockedApp = (
  ...posts: (PublicationWithOptionalApp | null | undefined)[]
): boolean => posts.some((post) => isBlockedPostApp(post?.app?.address));
