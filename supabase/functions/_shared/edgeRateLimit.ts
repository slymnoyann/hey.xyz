type RpcClient = {
  rpc: (
    fn: string,
    args: Record<string, unknown>
  ) => PromiseLike<{ data: unknown; error: { message?: string } | null }>;
};

export const TRANSLATE_RATE_LIMIT = 60;
/**
 * Cache-only reads never reach the provider, so they get their own, wider
 * bucket: a prefetch burst must not exhaust the budget the visible post needs.
 */
export const TRANSLATE_CACHE_ONLY_RATE_LIMIT = 240;
export const TRANSLATE_RATE_WINDOW_SECONDS = 60;
/**
 * Characters of uncached text one address may send to the model per window.
 * A reader scrolling a foreign-language feed sends a few thousand a minute;
 * cache hits do not count.
 */
export const TRANSLATE_IP_CHAR_BUDGET = 100_000;
export const TRANSLATE_IP_CHAR_BUDGET_WINDOW_SECONDS = 60;
/**
 * Tighter uncached character budgets for translations involving Chinese
 * (`targetLocale === "zh"` or Han-script source content), which represent
 * the bulk of automated/bot translation spend. Cache hits are never metered.
 */
export const TRANSLATE_ZH_IP_CHAR_BUDGET = 4_000;
export const TRANSLATE_ZH_GLOBAL_CHAR_BUDGET_PER_HOUR = 40_000;
export const TRANSLATE_ZH_MAX_CONTENT_LENGTH = 1_200;

export const hashRateLimitKeyPart = async (value: string): Promise<string> => {
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );

  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

export const clientIpFromRequest = (request: Request): string => {
  const forwarded = request.headers.get("x-forwarded-for");

  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();

    if (first) {
      return first;
    }
  }

  return (
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
};

/**
 * One retry for an RPC that failed to reach the database. A transient network
 * error between the function and its own database (seen on translate: the
 * rate limit and the cache read failing in the same second) otherwise turned
 * into a 429 for a reader who had not hit any limit.
 */
const RPC_RETRY_DELAY_MS = 150;

const rpcWithRetry = async (
  supabase: RpcClient,
  fn: string,
  args: Record<string, unknown>
): Promise<{ data: unknown; error: { message?: string } | null }> => {
  const first = await supabase.rpc(fn, args);

  if (!first.error) {
    return first;
  }

  await new Promise((resolve) => setTimeout(resolve, RPC_RETRY_DELAY_MS));

  return supabase.rpc(fn, args);
};

export const consumeEdgeRateLimit = async (
  supabase: RpcClient,
  key: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> => {
  const { data, error } = await rpcWithRetry(
    supabase,
    "consume_edge_rate_limit",
    {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds
    }
  );

  if (error) {
    console.error("Edge rate limit RPC failed:", error);
    return false;
  }

  return data === true;
};

/**
 * Weighted variant: spends `cost` units from the bucket. Returns null when the
 * database could not answer (for instance before the migration that adds the
 * function is applied), so callers can choose not to block on it.
 */
export const consumeEdgeRateBudget = async (
  supabase: RpcClient,
  key: string,
  limit: number,
  windowSeconds: number,
  cost: number
): Promise<boolean | null> => {
  const { data, error } = await rpcWithRetry(
    supabase,
    "consume_edge_rate_budget",
    {
      p_cost: Math.max(1, Math.ceil(cost)),
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds
    }
  );

  if (error) {
    console.error("Edge rate budget RPC failed:", error);
    return null;
  }

  return data === true;
};

export const rateLimitedJsonResponse = (
  corsHeaders: Record<string, string>,
  retryAfterSeconds = 60
) =>
  new Response(JSON.stringify({ message: "Too many requests" }), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Retry-After": String(retryAfterSeconds)
    },
    status: 429
  });
