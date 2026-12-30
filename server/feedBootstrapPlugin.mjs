import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Inlines the Discover bootstrap fetch into `index.html`.
 *
 * Why inline and not just the entry chunk: measured on the built bundle under the
 * fixed profile, the entry script finishes at ~4.5s, so a fetch started from
 * `main.tsx` leaves at 4.5s and the feed still paints at ~10.8s. The HTML parser
 * reaches an inline script at ~0.3s, which is the only place early enough to
 * overlap the whole bundle download.
 *
 * The script is deliberately dumb: one GET, two POSTs if that fails, a JSON
 * handoff on `window`, and a silent bail on any problem. Ordering, filtering, and caching stay in TypeScript
 * (`useHighlightsPostsBatch`), so a GraphQL or ranking change cannot silently
 * diverge here.
 */
const QUERY_FILE = resolve(
  import.meta.dirname,
  "../src/helpers/feedBootstrapQueries.ts"
);

const readQuery = (source, exportName) => {
  const pattern = new RegExp(
    `export const ${exportName} = (?:String\\.raw)?\`([\\s\\S]*?)\`;`
  );
  const match = pattern.exec(source);

  if (!match) {
    throw new Error(`feedBootstrap: could not read ${exportName}`);
  }

  // The indentation would travel in every document and every request.
  return match[1].replace(/\s+/g, " ").trim();
};

const HEY_APP_ADDRESS = "0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA";
const buildInlineScript = (env) => {
  const source = readFileSync(QUERY_FILE, "utf8");
  const rankQuery = readQuery(source, "FEED_BOOTSTRAP_RANK_QUERY");
  const hydrateQuery = readQuery(source, "FEED_BOOTSTRAP_HYDRATE_QUERY");

  // Mirrors HOME_FEED_POST_FILTER: cross-app builds drop the app scoping.
  const crossApp = env.VITE_ENABLE_CROSS_APP_HOME_FEED === "true";
  const filter = crossApp
    ? { postTypes: ["ROOT", "QUOTE"] }
    : { apps: [HEY_APP_ADDRESS], postTypes: ["ROOT", "QUOTE"] };

  const rankVariables = { request: { filter, pageSize: "FIFTY" } };
  const hydrateLimit = 10;
  // The server-side scan mirrors the Hey-only filter, so a cross-app build
  // keeps paging in the browser.
  const supabaseUrl = String(env.VITE_SUPABASE_URL ?? "").replace(/\/+$/, "");
  // VITE_DISCOVER_RANK_URL overrides the endpoint (a lab stub, a staging
  // project); "off" disables the server scan entirely.
  const rankUrlOverride = String(env.VITE_DISCOVER_RANK_URL ?? "").trim();
  const serverRankUrl =
    crossApp || rankUrlOverride === "off"
      ? ""
      : rankUrlOverride ||
        (supabaseUrl ? `${supabaseUrl}/functions/v1/discover-rank` : "");

  const rankUrlAttribute = serverRankUrl
    ? ` data-rank-url="${serverRankUrl.replace(/"/g, "&quot;")}"`
    : "";

  return `<script${rankUrlAttribute}>
(() => {
  try {
    // Only the guest home draws Discover. Running on every route would spend two
    // GraphQL requests on data that route never reads.
    if (window.location.pathname !== "/") return;
    // The server already put the ranked first page in this document.
    if (document.documentElement.hasAttribute("data-hey-discover")) return;

    var el = document.currentScript;

    // The whole 48h rank window in one response, scanned next to the API
    // (helpers/serverDiscoverRank). A plain GET with no headers, so there is no
    // CORS preflight. Any failure resolves null and the requests below start.
    // From a data attribute, not the script text: the CSP hash covers only the
    // text, so it stays the same for every endpoint.
    var serverRankUrl = (el && el.getAttribute("data-rank-url")) || "";
    if (serverRankUrl) {
      window.__heyDiscoverRankPromise = fetch(serverRankUrl, { credentials: "omit" })
        .then(function (response) { return response.ok ? response.json() : null; })
        .catch(function () { return null; });
    }
    var endpoint = ${JSON.stringify("https://api.lens.xyz/graphql")};
    var rankQuery = ${JSON.stringify(rankQuery)};
    var hydrateQuery = ${JSON.stringify(hydrateQuery)};
    var rankVariables = ${JSON.stringify(rankVariables)};
    var controller = new AbortController();

    // Plain text needs no CORS preflight either (helpers/lensFetch).
    var post = function (query, variables) {
      return fetch(endpoint, {
        method: "POST",
        credentials: "omit",
        headers: { "content-type": "text/plain;charset=UTF-8" },
        body: JSON.stringify({ query: query, variables: variables }),
        signal: controller.signal
      }).then(function (response) {
        return response.ok ? response.json() : null;
      });
    };

    var items = function (payload) {
      var list = payload && payload.data && payload.data.posts && payload.data.posts.items;
      return Array.isArray(list) ? list : [];
    };

    // The scan above holds all that these two queries ask for. They run when it
    // fails or is slow; sent with it, they only shared a phone's line with it.
    var scan = window.__heyDiscoverRankPromise && Promise.race([
      window.__heyDiscoverRankPromise,
      new Promise(function (resolve) { setTimeout(resolve, 2500); })
    ]);

    // Exposed so the bundle's fallback fetch (helpers/feedBootstrap) waits for
    // this request instead of sending the same two queries again.
    window.__heyFeedBootstrapPromise = Promise.resolve(scan).then(function (found) {
      if (found && found.complete === true) return null;
      setTimeout(function () { controller.abort(); }, 8000);
      return post(rankQuery, rankVariables);
    }).then(function (rankPayload) {
      var rankItems = items(rankPayload).filter(function (item) {
        return item && item.__typename === "Post";
      });
      if (!rankItems.length) return null;

      // Publish page 1 and its cursor before hydrating: the signed-in rank scan
      // (earlyHighlightsRankScan) continues this cursor and must not wait the
      // extra hydrate round trip it never reads.
      var rankPageInfo =
        rankPayload &&
        rankPayload.data &&
        rankPayload.data.posts &&
        rankPayload.data.posts.pageInfo;
      window.__heyFeedBootstrapRank = {
        fetchedAt: Date.now(),
        nextCursor:
          rankPageInfo && typeof rankPageInfo.next === "string"
            ? rankPageInfo.next
            : null,
        rankItems: rankItems
      };
      window.dispatchEvent(new Event("hey-feed-bootstrap-rank"));

      var ids = rankItems.slice(0, ${hydrateLimit}).map(function (item) {
        return String(item.id);
      });

      return post(hydrateQuery, {
        request: { filter: { posts: ids }, pageSize: "TEN" }
      }).then(function (hydratePayload) {
        var posts = items(hydratePayload);
        if (!posts.length) return null;

        var pageInfo =
          rankPayload &&
          rankPayload.data &&
          rankPayload.data.posts &&
          rankPayload.data.posts.pageInfo;
        var nextCursor =
          pageInfo && typeof pageInfo.next === "string" ? pageInfo.next : null;

        window.__heyFeedBootstrap = {
          fetchedAt: Date.now(),
          nextCursor: nextCursor,
          posts: posts,
          rankItems: rankItems
        };
        window.dispatchEvent(new Event("hey-feed-bootstrap"));

        if (el) el.remove();
        return window.__heyFeedBootstrap;
      });
    }).catch(function () { return null; });
  } catch (error) {}
})();
</script>`;
};

export const feedBootstrapPlugin = () => {
  let env = {};

  return {
    configResolved(config) {
      env = config.env ?? {};
    },
    name: "feed-bootstrap",
    transformIndexHtml(html) {
      // Every SPA entry shares index.html; the script itself checks the path so a
      // direct `/u/x` load does not pay for Discover data. Injecting here keeps the
      // PHP-rendered page and `vite preview` identical.
      if (!html.includes('id="_hey_"')) {
        return html;
      }

      return html.replace("</head>", `${buildInlineScript(env)}</head>`);
    }
  };
};

export default feedBootstrapPlugin;
