import { readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { earlyFeedEntryPlugin } from "./server/earlyFeedEntryPlugin.mjs";
import { feedBootstrapPlugin } from "./server/feedBootstrapPlugin.mjs";
import {
  createFeedChunkGroup,
  createMenuChunkGroup,
  createRouteChunkGroup,
  createWeb3ChunkGroup
} from "./server/feedChunkGroups.mjs";
import { phpStocksApiPlugin } from "./server/phpStocksProxy.mjs";
import { routePreloadPlugin } from "./server/routePreloadPlugin.mjs";
import { ssrLazyPlugin } from "./server/ssrLazyPlugin.mjs";
import { unfurlApiPlugin } from "./server/unfurlHandler.mjs";
import { translateApiPlugin } from "./server/vitePlugin.mjs";

const WALLETCONNECT_PROVIDER_PATH = "@walletconnect/ethereum-provider";
const WALLETCONNECT_ANALYTICS_NEEDLE = "features:{email:!1,socials:!1}";
const WALLETCONNECT_ANALYTICS_REPLACEMENT =
  "features:{email:!1,socials:!1,analytics:!1}";

const patchWalletConnectAppKitAnalytics = (code) => {
  if (!code.includes(WALLETCONNECT_ANALYTICS_NEEDLE)) {
    return code;
  }

  return code.replaceAll(
    WALLETCONNECT_ANALYTICS_NEEDLE,
    WALLETCONNECT_ANALYTICS_REPLACEMENT
  );
};

const stripOgDiskCachePlugin = () => ({
  apply: "build",
  closeBundle() {
    const cacheDir = path.resolve(process.cwd(), "dist/og/.cache");
    let names = [];

    try {
      names = readdirSync(cacheDir);
    } catch {
      return;
    }

    for (const name of names) {
      if (!name.includes(".sqlite")) {
        continue;
      }

      rmSync(path.join(cacheDir, name), { force: true });
    }
  },
  name: "strip-og-disk-cache"
});

const disableWalletConnectAppKitAnalytics = () => ({
  enforce: "pre",
  name: "disable-walletconnect-appkit-analytics",
  transform(code, id) {
    if (!id.includes(WALLETCONNECT_PROVIDER_PATH)) {
      return null;
    }

    const patchedCode = patchWalletConnectAppKitAnalytics(code);

    if (patchedCode === code) {
      return null;
    }

    return {
      code: patchedCode,
      map: null
    };
  }
});

const injectSiteUrlPlugin = (mode) => ({
  name: "inject-site-url",
  transformIndexHtml(html) {
    const env = loadEnv(mode, process.cwd(), "");
    const siteUrl = (env.VITE_SITE_URL ?? "https://hey.xyz").replace(/\/$/, "");

    // Defer the Tailwind bundle so the inline boot brand can FCP without waiting
    // on ~180KB CSS. Activation is public/boot-activate-css.js, inlined: as a file
    // it was a render-blocking request of its own (no inline onload /
    // unsafe-hashes). App styles apply as soon as the sheet loads.
    const bootActivateCss = readFileSync(
      new URL("./public/boot-activate-css.js", import.meta.url),
      "utf8"
    ).trim();
    let withDeferredCss = html.replace(
      /<link\s+rel="stylesheet"([^>]*?)\s+href="([^"]+\.css)"([^>]*)>/g,
      (_match, pre, href, post) =>
        `<link rel="stylesheet"${pre} href="${href}"${post} media="print" fetchpriority="high" data-hey-defer-css>` +
        `<noscript><link rel="stylesheet"${pre} href="${href}"${post}></noscript>`
    );

    if (withDeferredCss.includes("data-hey-defer-css")) {
      withDeferredCss = withDeferredCss.replace(
        "</head>",
        () => `<script>${bootActivateCss}</script></head>`
      );
    }

    return withDeferredCss.replaceAll("%SITE_URL%", siteUrl);
  }
});

const AGENT_MARKDOWN_ALIASES = {
  "/social-payment/leaderboard.html.md": "/social-payment-leaderboard.md",
  "/social-payment/leaderboard.md": "/social-payment-leaderboard.md"
};

const resolveAgentMarkdownPublicPath = (pathname) => {
  if (AGENT_MARKDOWN_ALIASES[pathname]) {
    return AGENT_MARKDOWN_ALIASES[pathname];
  }

  if (pathname.endsWith(".html.md")) {
    return `${pathname.slice(0, -".html.md".length)}.md`;
  }

  return pathname.endsWith(".md") ? pathname : null;
};

/**
 * `decodeURIComponent` throws URIError on malformed escapes (`/%E0%A4%A`), and
 * this middleware runs on every request. An uncaught throw there rejects a
 * Connect callback and takes the whole dev/preview process down with it, so the
 * decode has to fail as a value instead of an exception.
 */
const decodeRequestPathname = (url) => {
  try {
    return decodeURIComponent((url ?? "").split("?")[0] ?? "");
  } catch {
    return null;
  }
};

const agentMarkdownPlugin = () => {
  const attach = (server) => {
    server.middlewares.use(async (req, res, next) => {
      const pathname = decodeRequestPathname(req.url);

      if (pathname === null) {
        res.statusCode = 400;
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.end("Bad request");
        return;
      }

      const publicPath = resolveAgentMarkdownPublicPath(pathname);
      if (!publicPath) {
        next();
        return;
      }

      const { readFile } = await import("node:fs/promises");
      const { join } = await import("node:path");
      const filePath = join(
        process.cwd(),
        "public",
        publicPath.replace(/^\//, "")
      );

      try {
        const markdown = await readFile(filePath, "utf8");
        res.statusCode = 200;
        res.setHeader("Content-Type", "text/markdown; charset=utf-8");
        res.end(markdown);
      } catch {
        next();
      }
    });
  };

  return {
    configurePreviewServer: attach,
    configureServer: attach,
    name: "agent-markdown"
  };
};

export default defineConfig(({ mode }) => ({
  build: {
    // Noto CJK subsets are small enough for Vite's 4 KB default, so they were
    // base64-inlined into the font stylesheets: 115 KB raw each, and the bytes
    // cannot be cached or shared across pages. Emit font files instead.
    assetsInlineLimit: (filePath) =>
      /\.(woff2?|ttf|otf)$/i.test(filePath) ? false : undefined,
    chunkSizeWarningLimit: 4000,
    modulePreload: {
      // HTML entry: mobile LCP suffers when dozens of chunks compete with the
      // logo/font, so index.html only modulepreloads the shell vendor cores and
      // the browser discovers the rest from the entry graph at normal priority.
      //
      // Dynamic import() (hostType "js"): preload every dependency at once.
      // Those chunks are fetched anyway when the import resolves; without the
      // list the browser finds them one level at a time (guest home feed was
      // 6 network waves, post detail 5). Same bytes, fewer round trips.
      // Costs ~10 KB gz of dependency lists in the entry chunk.
      resolveDependencies: (_filename, deps, { hostType }) => {
        if (hostType === "js") {
          return deps;
        }

        const allowedChunkPatterns = [
          "/rolldown-runtime-",
          "/preload-helper-",
          "/react-vendor-",
          "/apollo-",
          "/indexer-",
          // Imported by the entry. Without these the browser finds them one
          // round trip later, after the entry has downloaded.
          "/early-feed-",
          "/query-vendor-"
        ];

        return deps.filter((dep) =>
          allowedChunkPatterns.some((pattern) => dep.includes(pattern))
        );
      }
    },
    rollupOptions: {
      output: {
        // Merged feed chunks are named after every route that loads them.
        chunkFileNames: ({ name }) =>
          name.startsWith("feed~")
            ? "assets/feed-[hash].js"
            : "assets/[name]-[hash].js",
        // Rolldown ignores `manualChunks` when `codeSplitting` is set, so the
        // three vendor groups live in the newer API. Keep the chunk names:
        // modulePreload's allowlist and check-js-preload-budget.mjs match them.
        codeSplitting: {
          // Default `includeDependenciesRecursively: true` keeps dependencies in
          // each group (matches manualChunks). Priorities make apollo win over
          // indexer, so generated indexer types do not swallow apollo/graphql.
          groups: [
            {
              // Keep the pre-React Discover rank/LCP entry out of `$initial` /
              // app-initial so loading `earlyFeed-*.js` does not pull React.
              // Must outrank `app-initial` or emitFile's entry is rewritten to
              // `import "./index-*.js"`.
              name: "early-feed",
              priority: 100,
              test: /[\\/]src[\\/]earlyFeed[\\/]|[\\/]helpers[\\/](earlyDiscoverFeed|earlyPostResponses|fetchHighlightsRankPagesPlain)\.ts$/
            },
            {
              name: "apollo",
              priority: 50,
              test: /node_modules[\\/](@apollo|graphql)[\\/]/
            },
            {
              name: "react-vendor",
              priority: 45,
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/
            },
            {
              name: "indexer",
              priority: 40,
              test: /[\\/]src[\\/]indexer[\\/]generated/
            },
            {
              // One chunk for React Query. Left to automatic chunking,
              // `useBaseQuery` splits from `useQuery` and lands one discovery
              // wave deeper (PostAccount → PremiumBadge → usePremiumTier →
              // useQuery → useBaseQuery), costing an extra round trip on the
              // cold path.
              name: "query-vendor",
              priority: 38,
              test: /node_modules[\\/]@tanstack[\\/]react-query[\\/]/
            },
            {
              // Predictable name so the preload budget guard can block it.
              // Motion must stay out of the shell graph; see docs/perf-js.md.
              name: "motion-vendor",
              priority: 35,
              test: /node_modules[\\/](framer-)?motion[\\/]/
            },
            /**
             * Collapse the initial module graph into a few chunks. On by default;
             * `HEY_INITIAL_CHUNKS=0` restores the pre-2026-10-22 output.
             *
             * Measured on the built bundle under the fixed profile: 89 chunks /
             * 6 waves / 277 KB became 6 / 2 / 256 KB, and home LCP 15.8s -> 13.8s,
             * CLS 0.30 -> 0.10 (preview, N=3). The 2026-10-18 attempt at the same
             * collapse threw `TypeError: e is not a function` from chunk order;
             * `pnpm test:smoke` now walks every lazy route plus the lazy surfaces,
             * which is the gate that failure needed, so the collapse is retried.
             */
            ...(process.env.HEY_INITIAL_CHUNKS === "0"
              ? []
              : [{ name: "app-initial", priority: 10, tags: ["$initial"] }]),
            // See server/feedChunkGroups.mjs. `HEY_WEB3_CHUNKS=0` turns it off.
            ...(process.env.HEY_WEB3_CHUNKS === "0"
              ? []
              : [createWeb3ChunkGroup()]),
            createMenuChunkGroup(),
            // See server/feedChunkGroups.mjs. `HEY_FEED_CHUNKS=0` turns it off.
            ...(process.env.HEY_FEED_CHUNKS === "0"
              ? []
              : [createFeedChunkGroup()]),
            // See server/feedChunkGroups.mjs. `HEY_ROUTE_CHUNKS=0` turns it off.
            ...(process.env.HEY_ROUTE_CHUNKS === "0"
              ? []
              : [
                  createRouteChunkGroup("post", [
                    "src/components/Post/index.tsx"
                  ]),
                  createRouteChunkGroup("profile", [
                    "src/components/Account/index.tsx"
                  ])
                ])
          ]
        }
        // Do not force viem/wagmi/prosekit/livepeer/motion into shared
        // chunks: the main graph statically imports small pieces of those
        // packages, which would pull the entire heavy chunk on every route.
        //
        // Do not group the initial `src/` graph either. Measured 2026-10-18:
        // `{ tags: ["$initial"] }` collapsed 92 chunks / 6 waves into 21 / 4 and
        // 262 KB gzip, but the bundle threw `TypeError: e is not a function`
        // (chunk evaluation order). `strictExecutionOrder` fixed execution but
        // raised the cold path to 293 KB gzip, and
        // `includeDependenciesRecursively: false` to 294 KB / 5 waves — both
        // worse than the 277 KB / 6-wave baseline. Bigger chunks also widen
        // cache invalidation. Revisit only with a runtime smoke gate in CI.
      }
    },
    // Vite's default ("baseline-widely-available") is chrome111/edge111. The
    // last Chrome, Edge and Opera on Windows 7/8 are 109, so syntax (and CSS,
    // which follows this target) is lowered for them too. Runtime APIs newer
    // than that are polyfilled in index.html. Firefox ESR 115 is covered by
    // the default firefox114.
    target: ["chrome109", "edge109", "firefox114", "safari16.4"]
  },
  optimizeDeps: {
    exclude: ["heic-to", "heic-to/csp"],
    rolldownOptions: {
      plugins: [
        {
          name: "disable-walletconnect-appkit-analytics",
          setup(build) {
            build.onLoad(
              { filter: /ethereum-provider\/dist\/index\.(es|cjs)\.js$/ },
              async (args) => {
                const { readFile } = await import("node:fs/promises");
                const contents = patchWalletConnectAppKitAnalytics(
                  await readFile(args.path, "utf8")
                );

                return {
                  contents,
                  loader: "js"
                };
              }
            );
          }
        }
      ]
    }
  },
  plugins: [
    disableWalletConnectAppKitAnalytics(),
    ssrLazyPlugin(),
    react(),
    tailwindcss(),
    translateApiPlugin(),
    unfurlApiPlugin(),
    phpStocksApiPlugin(),
    feedBootstrapPlugin(),
    earlyFeedEntryPlugin(),
    routePreloadPlugin(),
    injectSiteUrlPlugin(mode),
    agentMarkdownPlugin(),
    stripOgDiskCachePlugin()
  ],
  preview: {
    allowedHosts: true,
    // Local preview only: lets the JS Self-Profiling API (`new Profiler()`) run
    // so feed render cost can be attributed per function. Production is served
    // by .htaccess / PHP and never sees this header.
    headers: { "Document-Policy": "js-profiling" }
  },
  resolve: {
    // Vitest does not read the tsconfig paths under Vite 8.1.
    alias: { "@": path.resolve(import.meta.dirname, "src") },
    tsconfigPaths: true
  },
  test: {
    environment: "node",
    include: [
      "src/**/*.test.ts",
      "src/**/*.test.tsx",
      "server/**/*.test.mjs",
      "script/**/*.test.ts",
      "supabase/functions/**/*.test.ts"
    ]
  }
}));
