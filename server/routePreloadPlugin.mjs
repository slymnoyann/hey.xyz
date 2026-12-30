/**
 * Route-chunk modulepreload for the home route, plus the visitor's message
 * catalog on every route. `VITE_ROUTE_PRELOAD=off` turns it off; see the note
 * in `transformIndexHtml`.
 *
 * The shell's own `modulePreload` stays limited to the vendor cores
 * (docs/perf-js.md, `check:js-budget`). The route a cold visit lands on,
 * though, is not speculative: the home feed cannot paint until its route chunk
 * and that chunk's static imports have run. Those were only requested once the
 * entry chunk had executed and React reached the lazy boundary — measured under
 * the mobile lab profile, the Home chunk and its 38 imports started at 4.5s,
 * HomeHighlights and its 70 imports at 5.0s, and the feed card painted at ~7s
 * although its image had arrived at 3.6s.
 *
 * This plugin reads the built graph, takes the static import closure of the
 * route's lazy chunk minus everything the entry already loads, and ships it as
 * a JSON attribute on one small inline script. At parse time the script picks
 * the list for the visitor and adds `<link rel="modulepreload">` for it,
 * so the same files download alongside the shell instead of after it. Nothing
 * new is fetched: only files that route always executes before its first
 * paint. The script text never changes (the lists live in the attribute), so
 * its CSP hash is stable from build to build.
 */
import { resolve } from "node:path";

/**
 * Home only. A list shares the line with the shell from the first byte, even at
 * low priority, and pays only where the route needs little else. Measured on
 * slow 4G (2026-12): lists for posts, profiles, communities and the text pages
 * gained nothing behind a server view, and wherever there is none (members,
 * `/search`) they kept the page away 0.6 to 1.9 s longer. Those routes start in
 * `waitForServerViewRoute.ts`, as soon as the shell runs.
 */
const ROUTE_MODULES = {
  home: ["src/components/Home/index.tsx"],
  /** The Discover feed panel, mounted by Home for guests. */
  homeGuest: [
    "src/components/Home/HomeHighlights.tsx",
    "src/components/Post/Actions/index.tsx",
    "src/components/Shared/Post/LinkPreviewCard.tsx",
    "src/components/Shared/Navbar/BottomNavigation.tsx"
  ]
};

const AUTH_STORE_KEY = "auth.store";

const INLINE_SCRIPT = `(() => {
  try {
    var el = document.currentScript;
    var map = JSON.parse((el && el.getAttribute("data-route-preload")) || "{}");
    // main.tsx waits for the catalog before its first render, on every route.
    var hrefs = (map["locale:" + document.documentElement.lang] || []).slice();
    var early = hrefs.length;
    if (window.location.pathname === "/") {
      // Signed-in visitors land on their own feed; only guests mount Discover.
      var auth = null;
      try { auth = localStorage.getItem(${JSON.stringify(AUTH_STORE_KEY)}); } catch (e) {}
      var signedIn = !!auth && auth.indexOf('"accessToken"') !== -1 && auth.indexOf('"accessToken":null') === -1;
      hrefs = hrefs.concat(map.home || [], signedIn ? [] : map.homeGuest || []);
    }
    for (var i = 0; i < hrefs.length; i++) {
      var link = document.createElement("link");
      link.rel = "modulepreload";
      link.crossOrigin = "";
      // The shell's own files go first; the route needs them to run anyway.
      if (i >= early) link.fetchPriority = "low";
      link.href = hrefs[i];
      document.head.appendChild(link);
    }
  } catch (error) {}
})();`;

const collectClosure = (bundle, startFiles) => {
  const seen = new Set();
  const stack = [...startFiles];

  while (stack.length) {
    const fileName = stack.pop();

    if (!fileName || seen.has(fileName)) {
      continue;
    }

    const chunk = bundle[fileName];

    if (!chunk || chunk.type !== "chunk") {
      continue;
    }

    seen.add(fileName);
    stack.push(...chunk.imports);
  }

  return seen;
};

export const buildRoutePreloadMap = (bundle, root, base = "/") => {
  const chunks = Object.values(bundle).filter((item) => item.type === "chunk");
  const byModule = new Map(
    chunks
      .filter((chunk) => chunk.facadeModuleId)
      .map((chunk) => [chunk.facadeModuleId, chunk.fileName])
  );
  // A route merged into a shared chunk (feedChunkGroups) is no chunk's facade.
  const findChunk = (id) =>
    byModule.get(id) ??
    chunks.find((chunk) => chunk.moduleIds?.includes(id))?.fileName;
  // Everything the entries already pull in (their static closure) is loaded
  // anyway, and the vendor cores are modulepreloaded by Vite itself.
  const initial = collectClosure(
    bundle,
    chunks.filter((chunk) => chunk.isEntry).map((chunk) => chunk.fileName)
  );
  const map = {};

  for (const [key, modules] of Object.entries(ROUTE_MODULES)) {
    const starts = modules
      .map((module) => findChunk(resolve(root, module)))
      .filter(Boolean);

    if (starts.length !== modules.length) {
      throw new Error(
        `routePreload: no chunk for ${modules.join(", ")} — was the route renamed?`
      );
    }

    map[key] = [...collectClosure(bundle, starts)]
      .filter((fileName) => !initial.has(fileName))
      .sort()
      .map((fileName) => `${base}${fileName}`);
  }

  for (const chunk of chunks) {
    for (const id of chunk.moduleIds ?? []) {
      const locale = id
        .slice(root.length)
        .match(
          /^\/src\/i18n\/(?:locales|suggestedGroups|overrides)\/(\w\w)\.(?:ts|json)$/
        )?.[1];

      if (locale && !initial.has(chunk.fileName)) {
        const key = `locale:${locale}`;
        map[key] ??= [];
        map[key].push(`${base}${chunk.fileName}`);
      }
    }
  }

  // A guest home loads Home first; do not list its files twice.
  const homeFiles = new Set(map.home);
  map.homeGuest = map.homeGuest.filter((href) => !homeFiles.has(href));

  return map;
};

export const routePreloadPlugin = () => {
  let root = process.cwd();
  let base = "/";

  return {
    apply: "build",
    configResolved(config) {
      root = config.root;
      base = config.base || "/";
    },
    name: "route-preload",
    transformIndexHtml: {
      handler(html, context) {
        // Was off until 2026-12: the feed once laid out before the shell's
        // height chain and shifted by 0.35. With the merged feed chunks the
        // same test (e2e/prodCls.spec.ts) stays at baseline. Re-check it when
        // changing this file or feedChunkGroups.mjs.
        if (
          !context.bundle ||
          !html.includes('id="_hey_"') ||
          process.env.VITE_ROUTE_PRELOAD === "off"
        ) {
          return html;
        }

        const map = buildRoutePreloadMap(context.bundle, root, base);
        const attribute = JSON.stringify(map).replace(/'/g, "&#39;");

        return html.replace(
          "</head>",
          `<script data-route-preload='${attribute}'>\n${INLINE_SCRIPT}\n</script></head>`
        );
      },
      order: "post"
    }
  };
};

export default routePreloadPlugin;
