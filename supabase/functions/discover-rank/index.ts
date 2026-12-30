/**
 * GET /functions/v1/discover-rank — every Discover rank row of the last 72h in
 * one response, for the guest home's first paint. See `_shared/discoverRank.ts`.
 *
 * Public and read-only: it returns what anyone can ask Lens for. A plain GET
 * with no custom headers, so the browser sends it without a CORS preflight —
 * the preflight would have cost one more round trip on the critical path.
 */
import {
  type DiscoverRankScan,
  scanDiscoverRank
} from "../_shared/discoverRank.ts";

/** Served as fresh from this isolate's memory. */
const FRESH_MS = 30_000;
/** Served immediately while a background scan refreshes it. */
const STALE_MS = 120_000;

let cached: DiscoverRankScan | null = null;
let inflight: Promise<DiscoverRankScan> | null = null;

const refresh = (): Promise<DiscoverRankScan> => {
  inflight ??= scanDiscoverRank()
    .then((scan) => {
      // A partial scan is never cached: the next request tries again, and the
      // client falls back to its own scan for this one.
      if (scan.complete) {
        cached = scan;
      }

      return scan;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
};

const respond = (scan: DiscoverRankScan, status = 200) =>
  new Response(JSON.stringify(scan), {
    headers: {
      "Access-Control-Allow-Origin": "*",
      // Browsers may reuse it briefly; shared caches a little longer.
      "Cache-Control":
        "public, max-age=15, s-maxage=30, stale-while-revalidate=60",
      "Content-Type": "application/json"
    },
    status
  });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Methods": "GET",
        "Access-Control-Allow-Origin": "*"
      },
      status: 204
    });
  }

  if (request.method !== "GET") {
    return new Response(null, { status: 405 });
  }

  const age = cached ? Date.now() - cached.fetchedAt : Number.POSITIVE_INFINITY;

  if (cached && age < FRESH_MS) {
    return respond(cached);
  }

  if (cached && age < STALE_MS) {
    void refresh();
    return respond(cached);
  }

  try {
    return respond(await refresh());
  } catch {
    return respond(
      {
        complete: false,
        fetchedAt: Date.now(),
        nextCursor: null,
        rankItems: []
      },
      502
    );
  }
});
