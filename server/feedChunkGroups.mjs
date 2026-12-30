/**
 * Merges the home feed's route code into a few chunks.
 *
 * Automatic chunking split it into ~119 files, mostly under 1 KB. They were
 * requested in two waves before the first post could paint.
 *
 * `entriesAware` keeps modules apart by which routes load them, and only
 * subgroups below the threshold are merged, so light pages stay light.
 */
import { resolve } from "node:path";

const FEED_ENTRIES = [
  "src/components/Home/index.tsx",
  "src/components/Home/HomeHighlights.tsx"
];
// 4000 left ~111 feed chunks, 55 of them under 4 KB: profile and post pages
// fetched ~100 of them one by one (222 scripts on a post page), and Google's
// URL Inspection stopped fetching before the page was complete. 60000 gives
// ~23 feed chunks for about the same bytes.
const MERGE_THRESHOLD_BYTES = Number(
  process.env.HEY_FEED_CHUNK_BYTES ?? 60_000
);

/**
 * Modules a merge must never move: heavy libraries kept off pages that do not
 * use them (see vite.config.mjs) and per-locale message files, which a merge
 * could fold into another language's chunk.
 */
const SHARED_EXCLUDE =
  /node_modules[\\/](?:\.pnpm[\\/])?(?:@?viem|@?wagmi|@wagmi|@reown|@walletconnect|@coinbase|@metamask|@safe-global|prosekit|@prosekit|prosemirror-[^\\/]+|@livepeer|livepeer|hls\.js|motion|framer-motion|heic-to|firebase|@firebase|lit|@lit|lit-html|@noble|ox|abitype|browser-image-compression)[\\/@]|[\\/]src[\\/]i18n[\\/](?:locales|overrides)[\\/]|[\\/]src[\\/]earlyFeed[\\/]|\.json(?:\?|$)/;

/** viem and what it is built on: none of them imports app code. */
const WEB3_LIBRARY =
  /node_modules[\\/](?:\.pnpm[\\/])?(?:viem|ox|abitype|@noble|@scure)[\\/@+]/;

/**
 * True when the module, or anything it statically imports, is excluded.
 * Groups take a captured module's dependencies with it
 * (`includeDependenciesRecursively`), so excluding viem itself was not
 * enough: a `src/` module that imports viem dragged it into the route chunk.
 */
const createReachesExcluded = () => {
  const memo = new Map();

  const reaches = (id, getModuleInfo, stack = new Set()) => {
    if (memo.has(id)) {
      return memo.get(id);
    }

    if (SHARED_EXCLUDE.test(id)) {
      memo.set(id, true);
      return true;
    }

    if (stack.has(id)) {
      return false;
    }

    stack.add(id);
    const info = getModuleInfo(id);
    const result = Boolean(
      info?.importedIds.some((dep) => reaches(dep, getModuleInfo, stack))
    );
    stack.delete(id);
    memo.set(id, result);

    return result;
  };

  return reaches;
};

const collectStaticModules = (entries, getModuleInfo) => {
  const seen = new Set();
  const stack = entries.map((entry) => resolve(process.cwd(), entry));

  while (stack.length) {
    const id = stack.pop();

    if (seen.has(id)) {
      continue;
    }

    const info = getModuleInfo(id);

    if (!info) {
      continue;
    }

    seen.add(id);
    stack.push(...info.importedIds);
  }

  return seen;
};

/** Rolldown `codeSplitting` group; lower priority than the vendor groups. */
export const createFeedChunkGroup = () => {
  let feedModules = null;
  const reachesExcluded = createReachesExcluded();

  return {
    entriesAware: true,
    entriesAwareMergeThreshold: MERGE_THRESHOLD_BYTES,
    name: (moduleId, context) => {
      feedModules ??= collectStaticModules(FEED_ENTRIES, (id) =>
        context.getModuleInfo(id)
      );

      // Web3 and other heavy libraries stay in automatic chunks: merged into
      // feed chunks, viem's `ox`/`abitype` error classes ended up in a chunk
      // cycle and threw "Class extends value undefined" at load.
      return feedModules.has(moduleId) &&
        !reachesExcluded(moduleId, (id) => context.getModuleInfo(id))
        ? "feed"
        : null;
    },
    priority: 5
  };
};

/**
 * Same merge as the feed group for one route's own code (profile, post):
 * those pages pulled ~90 more sub-2 KB chunks of their own. Narrower than a
 * site-wide group on purpose: a catch-all `src/` group (tried 2026-12-15) put
 * headlessui and viem error classes into chunk cycles ("Class extends value
 * undefined", "reading 'RenderStrategy'"), and `strictExecutionOrder`, which
 * fixes that, grew the cold path from 314 KB to 451 KB gzip.
 */
export const createRouteChunkGroup = (name, entries, priority = 4) => {
  let routeModules = null;
  const reachesExcluded = createReachesExcluded();

  return {
    entriesAware: true,
    entriesAwareMergeThreshold: MERGE_THRESHOLD_BYTES,
    name: (moduleId, context) => {
      // Static imports only. Following dynamic imports as well (2026-12-15)
      // put lazy dialogs into route chunk cycles: "be is not a function".
      routeModules ??= collectStaticModules(entries, (id) =>
        context.getModuleInfo(id)
      );

      return routeModules.has(moduleId) &&
        !reachesExcluded(moduleId, (id) => context.getModuleInfo(id))
        ? name
        : null;
    },
    priority
  };
};

/** Headless UI and what only it is built on: none of these import app code. */
const MENU_LIBRARY =
  /node_modules[\\/](?:\.pnpm[\\/])?(?:@headlessui|@react-aria|@react-stately|@react-types|@floating-ui[\\/+]react(?=[\\/@]))[\\/@+]/;

/**
 * Headless UI in one file. The route groups above cut it into three by which
 * pages load which part, and its parts call each other while they load: the
 * three chunks imported each other in a circle, and which one ran first
 * depended on the rest of the app. An unrelated change (2026-12-25) broke the
 * post page with "reading 'forwardRef'". A library on its own cannot be in a
 * circle with anything.
 */
export const createMenuChunkGroup = () => ({
  name: "menu-vendor",
  // After the feed group, which needs a React helper this library uses too:
  // the feed must not fetch the menus for it. Before the route groups.
  priority: 4.5,
  test: MENU_LIBRARY
});

/** Parts a guest's profile, post and Discover pages load for their first screen. */
const FIRST_SCREEN_PARTS = [
  "src/components/Account/AccountProfileFeeds.tsx",
  "src/components/Comment/CommentFeed.tsx",
  "src/components/Post/Actions/index.tsx",
  "src/components/Post/index.tsx",
  "src/components/Post/SinglePost.tsx",
  "src/components/Shared/Account/FollowUnfollowButton.tsx"
];

/**
 * The viem code those parts import, in one file. Automatic chunking split it
 * into ~50 files under 5 KB, asked for in a wave of their own just before the
 * page was ready. The group is exactly a closed set (every library module the
 * parts reach, with all of its dependencies), so nothing in it can import a
 * chunk that imports it back: that is what broke the wider merges above.
 */
export const createWeb3ChunkGroup = () => {
  let parts = null;

  return {
    name: (moduleId, context) => {
      parts ??= collectStaticModules(FIRST_SCREEN_PARTS, (id) =>
        context.getModuleInfo(id)
      );

      return parts.has(moduleId) && WEB3_LIBRARY.test(moduleId)
        ? "web3-core"
        : null;
    },
    priority: 9
  };
};
