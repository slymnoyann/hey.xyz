import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import { type Address, getAddress, type Hex } from "npm:viem@2.21.54";
import {
  DEFAULT_LENS_RPC_URL,
  RSS_CONTENT_DEDUP_WINDOW_MS,
  RSS_FEED_GROUPS,
  RSS_GROUP_ADDRESS_BY_GROUP,
  RSS_GROUP_LENS_FEED_BY_GROUP,
  RSS_RATE_LIMIT_MS,
  type RssFeedGroup
} from "../_shared/heyLensConstants.ts";
import { publishHeyPost } from "../_shared/lensHeyPost.ts";
import { orderRssCandidatesWithinTiers } from "../_shared/rssCandidateOrder.ts";
import {
  fetchAllRssItems,
  fetchRssItemsInBatches,
  formatRssPostContent,
  isDuplicateRssContent,
  isLowQualityRssHeadline,
  pickUnpostedItemCandidatesWithFallback,
  type RssContentDedupEntry,
  type RssFeedItem,
  type RssItemSelection
} from "../_shared/rssFeed.ts";
import {
  isPostableStockHeadline,
  STOCK_NEWS_DAILY_POST_CAP,
  STOCK_NEWS_FETCH_BATCH_SIZE,
  stockCashtagForFeedUrl
} from "../_shared/stockNewsFeeds.ts";
import {
  formatRssTweetText,
  postTweet,
  resolveXCredentials
} from "../_shared/xTweet.ts";

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    },
    status
  });

const isAuthorized = (request: Request, serviceRoleKey: string): boolean => {
  const authorization = request.headers.get("Authorization")?.trim() ?? "";
  const cronSecret = request.headers.get("x-cron-secret")?.trim() ?? "";
  const configuredCronSecret = Deno.env.get("HEY_RSS_CRON_SECRET")?.trim();

  if (authorization === `Bearer ${serviceRoleKey}`) {
    return true;
  }

  if (
    configuredCronSecret &&
    cronSecret.length > 0 &&
    cronSecret === configuredCronSecret
  ) {
    return true;
  }

  return false;
};

const resolveLensAccount = (): Address => {
  const raw = Deno.env.get("LENS_ACCOUNT")?.trim();

  if (!raw) {
    throw new Error("LENS_ACCOUNT is not configured");
  }

  return getAddress(raw);
};

const resolveSignerPrivateKey = (): Hex => {
  const raw = Deno.env.get("SIGNER_PRIVATE_KEY")?.trim();

  if (!raw) {
    throw new Error("SIGNER_PRIVATE_KEY is not configured");
  }

  return raw as Hex;
};

interface HeyRssRequestBody {
  feedGroup?: RssFeedGroup;
}

const DEEPSEEK_SUMMARY_URL = "https://api.deepseek.com/chat/completions";
const DEEPSEEK_SUMMARY_TIMEOUT_MS = 4_500;

/**
 * Generates a single crisp, factual context sentence from the RSS excerpt so
 * readers get value even on paywalled links. Gracefully returns null on any
 * timeout, missing key, or low-value output so posting is never blocked.
 */
const summarizeRssArticle = async (
  title: string,
  summary?: string
): Promise<string | null> => {
  const apiKey = Deno.env.get("DEEPSEEK_API_KEY")?.trim();
  const excerpt = summary?.trim();

  if (!(apiKey && excerpt && excerpt.length >= 40)) {
    return null;
  }

  try {
    const model = Deno.env.get("DEEPSEEK_MODEL")?.trim() || "deepseek-v4-flash";
    const response = await fetch(DEEPSEEK_SUMMARY_URL, {
      body: JSON.stringify({
        max_tokens: 90,
        messages: [
          {
            content:
              "You write concise one-sentence news context for a social feed. Output exactly one crisp, neutral English sentence (max 175 characters) explaining what happened or why it matters, using only facts from the provided title and excerpt. Never repeat the headline verbatim, never start with 'The article', and never use emojis, hashtags, or quotes.",
            role: "system"
          },
          {
            content: `Title: ${title}\nExcerpt: ${excerpt}`,
            role: "user"
          }
        ],
        model,
        temperature: 0,
        thinking: { type: "disabled" }
      }),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      method: "POST",
      signal: AbortSignal.timeout(DEEPSEEK_SUMMARY_TIMEOUT_MS)
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data?.choices?.[0]?.message?.content
      ?.replace(/\s+/g, " ")
      .trim();

    if (!raw || raw.length < 25 || raw.length > 220) {
      return null;
    }

    if (raw.toLowerCase() === title.trim().toLowerCase()) {
      return null;
    }

    return raw;
  } catch {
    return null;
  }
};

const isRssFeedGroup = (value: unknown): value is RssFeedGroup =>
  typeof value === "string" && Object.hasOwn(RSS_FEED_GROUPS, value);

const resolveFeedGroup = async (request: Request): Promise<RssFeedGroup> => {
  try {
    const body = (await request.json()) as HeyRssRequestBody;

    if (isRssFeedGroup(body.feedGroup)) {
      return body.feedGroup;
    }
  } catch {
    return "primary";
  }

  return "primary";
};

const resolveContentDedupCandidate = (
  candidates: readonly RssItemSelection[],
  recentContentPosts: readonly RssContentDedupEntry[]
): {
  itemLink: string;
  selection: RssItemSelection;
} | null => {
  for (const selection of candidates) {
    const itemLink = selection.item.link;

    if (
      isDuplicateRssContent(selection.item.title, itemLink, recentContentPosts)
    ) {
      continue;
    }

    return { itemLink, selection };
  }

  return null;
};

Deno.serve(async (request) => {
  try {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: corsHeaders,
        status: 204
      });
    }

    if (request.method !== "POST") {
      return jsonResponse(405, { message: "Method not allowed" });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = JSON.parse(
      Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"
    )["mysecret"];
    const lensRpcUrl = Deno.env.get("LENS_RPC_URL") ?? DEFAULT_LENS_RPC_URL;

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(500, {
        message: "Supabase service is not configured"
      });
    }

    if (!isAuthorized(request, serviceRoleKey)) {
      return jsonResponse(401, { message: "Unauthorized" });
    }

    const feedGroup = await resolveFeedGroup(request);
    const feedUrls = RSS_FEED_GROUPS[feedGroup];
    const groupFeedUrlList = feedUrls.map((feed) => feed.url);

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const runStartedAt = new Date();
    const windowEnd = runStartedAt;
    const rateLimitStart = new Date(runStartedAt.getTime() - RSS_RATE_LIMIT_MS);
    const contentDedupStart = new Date(
      runStartedAt.getTime() - RSS_CONTENT_DEDUP_WINDOW_MS
    );

    const { data: recentPosted, error: recentPostedError } = await supabase
      .from("hey_rss_post_log")
      .select("id, posted_at")
      .eq("status", "posted")
      .in("feed_url", groupFeedUrlList)
      .gte("posted_at", rateLimitStart.toISOString())
      .order("posted_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recentPostedError) {
      return jsonResponse(500, {
        error: recentPostedError.message,
        message: "Failed to read recent posts"
      });
    }

    if (recentPosted?.posted_at) {
      return jsonResponse(200, {
        feedGroup,
        message:
          "Skipped — this feed group already posted within the last 30 minutes",
        postedAt: recentPosted.posted_at,
        skipped: true
      });
    }

    if (feedGroup === "stocks") {
      const utcDayStart = new Date(
        Date.UTC(
          runStartedAt.getUTCFullYear(),
          runStartedAt.getUTCMonth(),
          runStartedAt.getUTCDate()
        )
      );
      const { count: postedToday, error: dailyCapError } = await supabase
        .from("hey_rss_post_log")
        .select("id", { count: "exact", head: true })
        .eq("status", "posted")
        .in("feed_url", groupFeedUrlList)
        .gte("posted_at", utcDayStart.toISOString());

      if (dailyCapError) {
        return jsonResponse(500, {
          error: dailyCapError.message,
          message: "Failed to read today's stock posts"
        });
      }

      if ((postedToday ?? 0) >= STOCK_NEWS_DAILY_POST_CAP) {
        return jsonResponse(200, {
          dailyCap: STOCK_NEWS_DAILY_POST_CAP,
          feedGroup,
          message: "Skipped — stock news already posted twice today",
          postedToday,
          skipped: true
        });
      }
    }

    const { data: postedRows, error: postedRowsError } = await supabase
      .from("hey_rss_post_log")
      .select("item_guid")
      .eq("status", "posted");

    if (postedRowsError) {
      return jsonResponse(500, {
        error: postedRowsError.message,
        message: "Failed to read posted RSS items"
      });
    }

    const { data: recentContentRows, error: recentContentError } =
      await supabase
        .from("hey_rss_post_log")
        .select("item_title, item_link")
        .eq("status", "posted")
        .gte("posted_at", contentDedupStart.toISOString());

    if (recentContentError) {
      return jsonResponse(500, {
        error: recentContentError.message,
        message: "Failed to read recent RSS content for deduplication"
      });
    }

    const recentContentPosts: RssContentDedupEntry[] = (recentContentRows ?? [])
      .map((row) => ({
        item_link: typeof row.item_link === "string" ? row.item_link : null,
        item_title: typeof row.item_title === "string" ? row.item_title : ""
      }))
      .filter((row) => row.item_title.length > 0);

    const postedGuids = new Set(
      (postedRows ?? [])
        .map((row) => row.item_guid)
        .filter(
          (guid): guid is string => typeof guid === "string" && guid.length > 0
        )
    );

    let rssItems: RssFeedItem[];

    try {
      rssItems =
        feedGroup === "stocks"
          ? await fetchRssItemsInBatches(feedUrls, STOCK_NEWS_FETCH_BATCH_SIZE)
          : await fetchAllRssItems(feedUrls);
    } catch (error) {
      // Unreachable feeds are an upstream condition, not a failure of this
      // run: report it (logged per feed above) and let the next run retry.
      const reason = error instanceof Error ? error.message : String(error);
      console.error("No RSS feed in this group could be fetched", {
        error: reason,
        feedGroup
      });

      return jsonResponse(200, {
        error: reason,
        feedGroup,
        feedsScanned: feedUrls.length,
        message: "Skipped — no feed in this group could be fetched",
        skipped: true
      });
    }

    const selectableItems =
      feedGroup === "stocks"
        ? rssItems.filter((item) =>
            isPostableStockHeadline(item.title, item.feedUrl)
          )
        : rssItems.filter((item) => !isLowQualityRssHeadline(item.title));

    const candidates = pickUnpostedItemCandidatesWithFallback(
      selectableItems,
      windowEnd,
      postedGuids
    );

    if (candidates.length === 0) {
      return jsonResponse(200, {
        feedGroup,
        feedsScanned: feedUrls.length,
        itemsFound: rssItems.length,
        lookbackTiers: ["60m", "6h", "24h"],
        message:
          feedGroup === "stocks"
            ? "No postable unposted stock headlines within 60m, 6h, or 24h lookback"
            : "No unposted RSS items found within 60m, 6h, or 24h lookback",
        postedGuidsCount: postedGuids.size,
        skipped: true,
        windowEnd: windowEnd.toISOString()
      });
    }

    const { data: feedPostRows, error: feedPostError } = await supabase
      .from("hey_rss_post_log")
      .select("feed_url, posted_at")
      .eq("status", "posted")
      .in("feed_url", groupFeedUrlList)
      .order("posted_at", { ascending: false })
      .limit(1000);

    if (feedPostError) {
      return jsonResponse(500, {
        error: feedPostError.message,
        message: "Failed to read recent feed publish times"
      });
    }

    const lastPostedAtByFeedUrl = new Map<string, number>();

    for (const row of feedPostRows ?? []) {
      if (
        typeof row.feed_url !== "string" ||
        typeof row.posted_at !== "string"
      ) {
        continue;
      }

      const postedAt = Date.parse(row.posted_at);

      if (!Number.isFinite(postedAt)) {
        continue;
      }

      const current = lastPostedAtByFeedUrl.get(row.feed_url);

      if (current === undefined || postedAt > current) {
        lastPostedAtByFeedUrl.set(row.feed_url, postedAt);
      }
    }

    const feedPriorityByUrl = new Map<string, number>(
      feedUrls.map((feed, index) => [feed.url, index])
    );

    const orderedCandidates = orderRssCandidatesWithinTiers(
      candidates,
      lastPostedAtByFeedUrl,
      feedPriorityByUrl,
      runStartedAt.getTime()
    );

    const resolvedCandidate = resolveContentDedupCandidate(
      orderedCandidates,
      recentContentPosts
    );

    if (!resolvedCandidate) {
      return jsonResponse(200, {
        candidateCount: candidates.length,
        contentDedupWindowHours: RSS_CONTENT_DEDUP_WINDOW_MS / (60 * 60 * 1000),
        feedGroup,
        feedsScanned: feedUrls.length,
        itemsFound: rssItems.length,
        message:
          "All candidate RSS items duplicate a recent title or article link",
        recentContentPostsCount: recentContentPosts.length,
        skipped: true,
        windowEnd: windowEnd.toISOString()
      });
    }

    const { itemLink, selection } = resolvedCandidate;
    const selectedItem = selection.item;
    const cashtag =
      feedGroup === "stocks"
        ? stockCashtagForFeedUrl(selectedItem.feedUrl)
        : null;

    if (feedGroup === "stocks" && !cashtag) {
      return jsonResponse(500, {
        feedUrl: selectedItem.feedUrl,
        message: "Stock cashtag missing for selected feed"
      });
    }

    const oneLineSummary = await summarizeRssArticle(
      selectedItem.title,
      selectedItem.summary
    );

    const postContent = formatRssPostContent(
      selectedItem,
      itemLink,
      cashtag ?? undefined,
      oneLineSummary
    );

    const { data: logRow, error: insertError } = await supabase
      .from("hey_rss_post_log")
      .upsert(
        {
          content: postContent,
          create_tx_hash: null,
          error_message: null,
          fee_tx_hash: null,
          feed_url: selectedItem.feedUrl,
          hey_slug: null,
          item_guid: selectedItem.guid,
          item_link: itemLink,
          item_published_at: selectedItem.publishedAt.toISOString(),
          item_title: selectedItem.title,
          lens_post_id: null,
          posted_at: null,
          status: "posting"
        },
        { onConflict: "item_guid" }
      )
      .select("id")
      .single();

    if (insertError || !logRow) {
      return jsonResponse(500, {
        error: insertError?.message ?? "unknown",
        message: "Failed to create RSS post log row"
      });
    }

    try {
      const lensAccount = resolveLensAccount();
      const signerPrivateKey = resolveSignerPrivateKey();

      const result = await publishHeyPost({
        content: postContent,
        feedAddress: RSS_GROUP_LENS_FEED_BY_GROUP[feedGroup],
        groupAddress: RSS_GROUP_ADDRESS_BY_GROUP[feedGroup],
        lensAccount,
        lensRpcUrl,
        signerPrivateKey,
        title: selectedItem.title
      });

      const postedAt = new Date().toISOString();
      const heyUrl = `https://hey.xyz/posts/${result.heySlug}`;

      let xTweetId: string | null = null;
      let xTweetText: string | null = null;
      let xError: string | null = null;

      const xCredentials = resolveXCredentials();
      if (xCredentials) {
        try {
          xTweetText = formatRssTweetText(
            selectedItem.title,
            selectedItem.sourceName,
            heyUrl
          );
          const tweetResult = await postTweet(xTweetText, xCredentials);
          xTweetId = tweetResult.tweetId;
          xTweetText = tweetResult.tweetText;
        } catch (error) {
          xError = error instanceof Error ? error.message : String(error);
          console.error("Failed to cross-post RSS item to X", {
            error: xError,
            heySlug: result.heySlug,
            itemGuid: selectedItem.guid
          });
        }
      }

      const { error: updateError } = await supabase
        .from("hey_rss_post_log")
        .update({
          create_tx_hash: result.createTxHash,
          fee_tx_hash: result.feeTxHash,
          hey_slug: result.heySlug,
          lens_post_id: result.lensPostId,
          posted_at: postedAt,
          status: "posted"
        })
        .eq("id", logRow.id);

      if (updateError) {
        return jsonResponse(500, {
          createTxHash: result.createTxHash,
          error: updateError.message,
          feeTxHash: result.feeTxHash,
          heySlug: result.heySlug,
          lensPostId: result.lensPostId,
          message: "Posted on Lens but failed to update log",
          xError,
          xTweetId
        });
      }

      if (xTweetId || xError) {
        const { error: xUpdateError } = await supabase
          .from("hey_rss_post_log")
          .update({
            x_error_message: xError,
            x_tweet_id: xTweetId
          })
          .eq("id", logRow.id);

        if (xUpdateError) {
          console.error("Failed to persist X cross-post log fields", {
            error: xUpdateError.message,
            heySlug: result.heySlug,
            itemGuid: selectedItem.guid,
            xError,
            xTweetId
          });
        }
      }

      return jsonResponse(200, {
        createTxHash: result.createTxHash,
        feedGroup,
        feedLabel: selectedItem.feedLabel,
        feeTxHash: result.feeTxHash,
        heyUrl,
        itemGuid: selectedItem.guid,
        itemLink,
        itemPublishedAt: selectedItem.publishedAt.toISOString(),
        itemTitle: selectedItem.title,
        lensFeedAddress: RSS_GROUP_LENS_FEED_BY_GROUP[feedGroup],
        lensPostId: result.lensPostId,
        message: xTweetId
          ? "RSS item posted to Hey and X"
          : xError
            ? "RSS item posted to Hey; X cross-post failed"
            : "RSS item posted to Hey",
        posted: true,
        postedAt,
        sourceName: selectedItem.sourceName,
        windowStart: selection.windowStart.toISOString(),
        windowTier: selection.windowTier,
        xError,
        xTweetId,
        xTweetText,
        xUrl: xTweetId ? `https://x.com/i/web/status/${xTweetId}` : null
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      await supabase
        .from("hey_rss_post_log")
        .update({
          error_message: errorMessage,
          status: "failed"
        })
        .eq("id", logRow.id);

      return jsonResponse(500, {
        error: errorMessage,
        itemGuid: selectedItem.guid,
        itemTitle: selectedItem.title,
        message: "Failed to post RSS item to Hey"
      });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Unhandled RSS auto-post error", { error: errorMessage });

    return jsonResponse(500, {
      error: errorMessage,
      message: "Unhandled RSS auto-post error"
    });
  }
});
