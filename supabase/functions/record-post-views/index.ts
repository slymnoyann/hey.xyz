import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  clientIpFromRequest,
  hashRateLimitKeyPart,
  rateLimitedJsonResponse
} from "../_shared/edgeRateLimit.ts";

const POST_ID_PATTERN = /^[0-9]{1,80}$/;
const INGEST_EVENT_LIMIT = 600;
const INGEST_WINDOW_SECONDS = 60;

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-lens-access-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

interface RecordPostViewsBody {
  postIds?: unknown;
}

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    },
    status
  });

const normalizePostIds = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  const unique = new Set<string>();

  for (const item of value) {
    if (typeof item !== "string") {
      continue;
    }

    const postId = item.trim();

    if (!POST_ID_PATTERN.test(postId)) {
      continue;
    }

    unique.add(postId);
  }

  return [...unique];
};

const consumeIngestWindow = async (
  supabase: ReturnType<typeof createClient>,
  viewerKey: string,
  events: number
): Promise<boolean> => {
  const { data, error } = await supabase.rpc(
    "consume_post_view_ingest_window",
    {
      p_events: events,
      p_key: viewerKey,
      p_limit: INGEST_EVENT_LIMIT,
      p_window_seconds: INGEST_WINDOW_SECONDS
    }
  );

  if (error) {
    console.error("Post view ingest window failed:", error);
    return false;
  }

  return data === true;
};

Deno.serve(async (request) => {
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
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { message: "Supabase service is not configured" });
  }

  let body: RecordPostViewsBody;

  try {
    body = (await request.json()) as RecordPostViewsBody;
  } catch {
    return jsonResponse(400, { message: "Invalid JSON body" });
  }

  const postIds = normalizePostIds(body.postIds);

  if (postIds.length === 0) {
    return jsonResponse(400, { message: "postIds is required" });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const ip = clientIpFromRequest(request);
  const viewerKey = await hashRateLimitKeyPart(`post-views:${ip}`);

  const allowed = await consumeIngestWindow(
    supabase,
    viewerKey,
    postIds.length
  );

  if (!allowed) {
    return rateLimitedJsonResponse(corsHeaders, INGEST_WINDOW_SECONDS);
  }

  const { data, error } = await supabase.rpc("increment_post_view_counts", {
    p_post_ids: postIds
  });

  if (error) {
    console.error("increment_post_view_counts failed:", error);
    return jsonResponse(500, { message: "Failed to record post views" });
  }

  const counts: Record<string, number> = {};

  for (const row of data ?? []) {
    if (
      row &&
      typeof row === "object" &&
      "post_id" in row &&
      "view_count" in row &&
      typeof row.post_id === "string"
    ) {
      counts[row.post_id] = Number(row.view_count) || 0;
    }
  }

  return jsonResponse(200, { counts });
});
