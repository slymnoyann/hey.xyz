import { CONTRACTS } from "./contracts";

// Lens and Hey Env Config
export const LENS_API_URL = "https://api.lens.xyz/graphql";
export const LENS_BRIDGE_URL = "https://lens.xyz/bridge";
export const ORB_SPONSOR_URL = "https://orbapi.xyz/sponsor-tx";
export const DEFAULT_COLLECT_TOKEN = CONTRACTS.defaultToken;
export const HEY_APP = CONTRACTS.app;
export const HEY_USERNAME_NAMESPACE = CONTRACTS.usernameNamespace;

/** Lens `@lens/` namespace USERNAME_LENGTH rule (see namespace `0x1aA55…`). */
export const LENS_USERNAME_MIN_LENGTH = 5;
export const LENS_USERNAME_MAX_LENGTH = 26;

/** Lens global social graph used by default for follows. */
export const LENS_GLOBAL_GRAPH =
  "0x433025d9718302E7B2e1853D712d96F00764513F" as const;

/** Lens global feed — profile / non-group original posts (omit-feed default). */
export const LENS_GLOBAL_FEED =
  "0xcB5E109FFC0E15565082d78E68dDDf2573703580" as const;

/** Lens `PostsFilter.apps` / `TimelineFilter.apps` — only content created via Hey */
export const HEY_ONLY_APPS_POST_FILTER = {
  apps: [HEY_APP]
};

/** When true, home feeds include cross-app interactions on post-rule threads. */
const ENABLE_CROSS_APP_HOME_FEED =
  import.meta.env.VITE_ENABLE_CROSS_APP_HOME_FEED === "true";

/** When true, feed list queries use lighter GraphQL fragments. Set to "false" to disable. */
export const FEED_LITE_FRAGMENT_ENABLED =
  import.meta.env.VITE_FEED_LITE_FRAGMENT !== "false";

/** Home explore/timeline GraphQL filter — omits app scoping when cross-app is enabled. */
export const HOME_FEED_POST_FILTER = ENABLE_CROSS_APP_HOME_FEED
  ? {}
  : HEY_ONLY_APPS_POST_FILTER;

export const HEY_TREASURY = "0x2032360d868912867d7d0c3cee9c08f0a3d2ead9";
export const ADDRESS_PLACEHOLDER = "0x2032…ead9";

// Application
export const BRAND_COLOR = "#FB3A5D";

const normalizeSiteUrl = (value: string | undefined): string => {
  const trimmed = value?.trim();

  if (!trimmed) {
    return "https://hey.xyz";
  }

  return trimmed.replace(/\/$/, "");
};

// URLs
export const SITE_URL = normalizeSiteUrl(import.meta.env.VITE_SITE_URL);
const STATIC_ASSETS_URL = "https://static.hey.xyz";
export const STATIC_IMAGES_URL = `${STATIC_ASSETS_URL}/images`;
export const DEFAULT_OG_IMAGE = `${STATIC_IMAGES_URL}/og/cover.png`;
export const HEY_OG_LOGO_URL = `${SITE_URL}/logo.png`;
export const TWITTER_SITE = "@heydotxyz";
/** `static.hey.xyz/heytoken.png` as 1344px WebP: 94 KB instead of 2.2 MB. */
export const PAGE_HEADER_HEYTOKEN_IMAGE = "/images/leaderboard-banner.webp";
export const LENS_MEDIA_SNAPSHOT_URL = "https://ik.imagekit.io/lens";
export const DEFAULT_AVATAR = `${STATIC_IMAGES_URL}/default.png`;
export const PLACEHOLDER_IMAGE = `${STATIC_IMAGES_URL}/placeholder.webp`;
export const BLOCK_EXPLORER_URL = "https://explorer.lens.xyz";
/** Blockscout (Etherscan-compatible) API behind `BLOCK_EXPLORER_URL`. */
export const BLOCK_EXPLORER_API_URL = `${BLOCK_EXPLORER_URL}/api`;
export const BASE_RPC_URL = "https://mainnet.base.org";
export const ETH_MAINNET_RPC_URL = "https://eth.drpc.org";
export const POLYGON_RPC_URL = "https://polygon.drpc.org";

// Storage
export const STORAGE_NODE_URL = "https://api.grove.storage";
export const IPFS_GATEWAY = "https://gw.ipfs-lens.dev/ipfs";

/**
 * Lens thumbnail CDN. It renders resized WebP variants of Grove blobs at
 * `thumbnailDimension<N>/<raw grove url>`. Not documented and not ours, so
 * `GROVE_MEDIA_THUMBNAILS_ENABLED` can turn it off without a code change.
 *
 * Measured: 128 / 384 / 512 / 768 are real resizes once generated (a cold
 * miss answers 302 while it builds, then settles at 200). 128 exists for
 * avatars: on the guest home feed (Nov 2026) 43 avatars drawn at 36–44px cost
 * 719 KB at 384 and 166 KB at 128 — all 200, WebP, exactly 128px. 1024 is deliberately
 * excluded: for some blobs it permanently returns the untouched original
 * (764 KB instead of 15 KB at 768), so it is not a safe maximum.
 * The Grove URL must stay raw inside the path — URL-encoding it returns 302.
 */
export const LENS_MEDIA_THUMBNAIL_URL = "https://media.orbapi.xyz";
export const GROVE_THUMBNAIL_WIDTHS = [128, 384, 512, 768] as const;

/** Set VITE_GROVE_MEDIA_THUMBNAILS=false to serve raw Grove blobs again. */
export const GROVE_MEDIA_THUMBNAILS_ENABLED =
  import.meta.env.VITE_GROVE_MEDIA_THUMBNAILS !== "false";

// Tokens / Keys
export const WALLETCONNECT_PROJECT_ID = "11687ebe53911779db41134fbcbe3775";
export const GIPHY_KEY = "yNwCXMKkiBrxyyFduF56xCbSuJJM8cMd"; // Read only safe key

export const LENS_NAMESPACE = "lens/";
export const NATIVE_TOKEN_SYMBOL = "GHO";
export const WRAPPED_NATIVE_TOKEN_SYMBOL = "WGHO";

export const MAX_IMAGE_UPLOAD = 8;

export const COMPOSER_MAX_CHARACTERS = 25000;

/** Show warning color when this many characters remain (X-style ~20 before limit). */
export const COMPOSER_CHAR_WARNING_REMAINING = 200;

/** Show numeric remaining count inside the ring at or below this threshold. */
export const COMPOSER_CHAR_COUNT_VISIBLE_REMAINING = 500;

/**
 * Composer media/quote column — same left edge as the editor text
 * (`px-4`/`px-5` + `size-11` avatar + `mr-3`).
 */
export const COMPOSER_PREVIEW_INSET_CLASS =
  "px-4 sm:px-5 pl-[4.5rem] sm:pl-[4.75rem]";

/** Media preview inside a composer quoted post — clip tall media, never scroll. */
export const COMPOSER_QUOTED_ATTACHMENT_SHELL_CLASS = "min-h-0 overflow-hidden";

/**
 * Fixed feed shell for compact link/mint/tx previews (`linkPreviewPx`).
 * Do not apply to EmbedPreviewCard — `max-h-16` collapses the 16:9 iframe.
 * Do not apply to OG LinkPreviewCard — the rich cover is `aspect-[1200/630]`.
 */
export const FEED_LINK_PREVIEW_SHELL_CLASS =
  "mt-3 min-h-16 max-h-16 shrink-0 overflow-hidden";

/**
 * OG 1.91:1 cover band (1200×630). The band is a *reservation*, not a crop: the
 * feed virtualizer sizes rows from it, so it stays fixed while the picture
 * inside is fitted whole.
 *
 * `object-cover` used to fill it and cut the sides off every image that was not
 * exactly 1.91:1 — a group cover reaches us as a 3.4:1 banner (ImageKit's
 * `tr:w-1200,h-630` keeps the source ratio), so its title was clipped
 * mid-word. The band now keeps its height and the cover is contained inside it,
 * with a blurred copy of the same image behind it instead of empty bars.
 */
export const FEED_LINK_PREVIEW_RICH_COVER_CLASS =
  "aspect-[1200/630] w-full shrink-0";

/** The picture inside that band: whole, centred, never cropped. */
export const FEED_LINK_PREVIEW_RICH_COVER_IMAGE_CLASS =
  "absolute inset-0 size-full object-contain";

/** Shared chrome for OG cards and the matching pending skeleton. */
export const FEED_LINK_PREVIEW_RICH_FRAME_CLASS =
  "mt-3 overflow-hidden rounded-card border border-border-default bg-surface-raised shadow-none";

/**
 * Fixed feed post actions row shell (matches `feedItemSizeEstimate` actionsPx).
 *
 * `@container` lets the row drop the view count when it is very narrow. The row
 * starts at the text column; only 320px phones borrow the avatar column, where
 * six actions would otherwise not fit.
 *
 * The icon centre sits 22px under the content and 22px above the hairline at
 * every width: a 44px row on phones, 36px plus 4px on each side from `md`.
 */
export const FEED_POST_ACTIONS_SHELL_CLASS =
  "@container mt-0 block w-full min-w-0 shrink-0 overflow-visible max-[340px]:-ml-12 max-[340px]:w-[calc(100%+3rem)] md:mt-1 md:pb-1";

/** Post detail shows the same row with 19.2px glyphs. */
export const DETAIL_POST_ACTIONS_CLASS = "[--spacing-icon-action:19.2px]";

/** Horizontal padding on the feed post card shell (`article`). */
export const FEED_POST_FRAME_PADDING_CLASS = "px-4 sm:px-5";

/** Post detail article: 16pt gutters on phones, 20pt from `sm`; 16/20/24pt vertical rhythm. */
export const DETAIL_POST_FRAME_CLASS =
  "px-4 pt-4 pb-1 sm:px-5 md:pt-5 md:pb-1 min-[1108px]:pt-6 min-[1108px]:pb-1";

/** Same gutters, but the feed's own top inset when a group/repost line sits first. */
export const DETAIL_POST_FRAME_COMPACT_TOP_CLASS =
  "px-4 pt-2 pb-1 sm:px-5 md:pb-1 min-[1108px]:pb-1";

/** Avatar + body row on post detail — same 12pt gap as the feed card. */
export const DETAIL_POST_INNER_ROW_CLASS =
  "flex items-start gap-x-3 overflow-visible";

/**
 * Space above a post, as much as its icons leave above the divider below it. A
 * post with a line above the author (community, repost) starts a little higher:
 * that line is small and brings air of its own.
 */
export const FEED_POST_INNER_CONTENT_FRAME_CLASS = "pt-3";
export const FEED_POST_CONTEXT_ROW_TOP_CLASS = "pt-2";

// Named transforms for ImageKit (downstream of Lens CDN snapshot URLs).
// Width/format only — no display-side quality compression (upload still compresses).
// `q-85` is visually indistinguishable from `q-100` at feed sizes and cuts the
// transfer roughly in half; `f-auto` lets ImageKit pick AVIF where supported.
// Grove blobs ignore these transforms (the thumbnail CDN resizes by width only),
// so keep this table in sync with public/og/bootstrap.php TRANSFORM_VISIBLE_CONTENT.
export const TRANSFORMS = {
  ATTACHMENT: "tr:w-1000,f-auto,q-90",
  /** Post detail attachment column ~577px; 2x retina ≈1000px. */
  ATTACHMENT_DETAIL_MOBILE: "tr:w-780,f-auto,q-90",
  /** Feed attachment column ~577px CSS; 2x retina ≈1000px so dense text stays sharp. */
  ATTACHMENT_FEED: "tr:w-1000,f-auto,q-85",
  /** Tiny blurred placeholder painted before the sharp feed image. */
  ATTACHMENT_FEED_LQIP: "tr:w-40,bl-6,q-20,f-auto",
  /** Mobile feed column ~350–390px CSS; 2x retina ≈780px. */
  ATTACHMENT_FEED_MOBILE: "tr:w-780,f-auto,q-85",
  // Avatars stay at q-100 (product decision). Keep public/og/post.php in sync.
  AVATAR_BIG: "tr:w-350,h-350,f-webp,q-100",
  AVATAR_SMALL: "tr:w-100,h-100,f-webp,q-100",
  AVATAR_TINY: "tr:w-50,h-50,f-webp,q-100",
  COVER: "tr:w-1350,h-400,f-webp,q-80",
  /** 2x of a ~670px profile cover. */
  COVER_2X: "tr:w-2016,h-597,f-webp,q-80",
  /** Mobile profile column ~390px; 2x retina ≈780px wide cover. */
  COVER_MOBILE: "tr:w-780,h-231,f-webp,q-80",
  /** A list row's cover, under a dark veil: detail past this is not visible. */
  COVER_ROW: "tr:w-384,h-114,f-webp,q-80",
  EXPANDED_AVATAR: "tr:w-1000,h-1000,f-webp,q-100",
  /** Full cover in lightbox — width-capped, no crop. */
  EXPANDED_COVER: "tr:w-2000,f-webp,q-100",
  /** Profile header avatar: 2x of its largest painted size (112px). */
  PROFILE_AVATAR: "tr:w-240,h-240,f-webp,q-80",
  /** The picture of a post on a notification: 3x of 56px, and of 144px alone. */
  THUMBNAIL: "tr:w-168,h-168,f-webp,q-85",
  THUMBNAIL_BIG: "tr:w-432,h-432,f-webp,q-85"
};
