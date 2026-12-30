import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import { resolveAccountAddressFromAccessToken } from "../_shared/referralLens.ts";
import { normalizeReferralAddress } from "../_shared/referralPremium.ts";

const LENS_ACCESS_TOKEN_HEADER = "X-Lens-Access-Token";
const MAX_MUTED_WORDS = 100;
const MAX_VALUE_LENGTH = 100;

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-lens-access-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

type MutedWordTarget = "content" | "tag";
type MutedWordActorTarget = "all" | "exclude-following";
type MutedWordsAction = "add" | "list" | "remove" | "update";

interface MutedWordsBody {
  action?: string;
  actorTarget?: string;
  expiresAt?: string | null;
  id?: string;
  targets?: unknown;
  value?: string;
}

interface MutedWordRow {
  actor_target: string;
  created_at: string;
  expires_at: string | null;
  id: string;
  targets: string[];
  value: string;
}

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    },
    status
  });

const extractLensAccessToken = (request: Request): string | null => {
  const token = request.headers.get(LENS_ACCESS_TOKEN_HEADER)?.trim() ?? "";
  return token.length > 0 ? token : null;
};

const sanitizeMutedWordValue = (value: string): string =>
  value
    .trim()
    .replace(/^#(?!\ufe0f)/, "")
    .replace(/(?:\r|\n|\u00AD|\u2060|\u200D|\u200C|\u200B)+/g, "");

const isMutedWordTarget = (value: unknown): value is MutedWordTarget =>
  value === "content" || value === "tag";

const isActorTarget = (value: unknown): value is MutedWordActorTarget =>
  value === "all" || value === "exclude-following";

const isMutedWordsAction = (value: unknown): value is MutedWordsAction =>
  value === "add" ||
  value === "list" ||
  value === "remove" ||
  value === "update";

const parseExpiresAt = (value: unknown): string | null | undefined => {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value !== "string" || value.trim().length === 0) {
    return undefined;
  }

  const parsed = Date.parse(value);

  if (!Number.isFinite(parsed)) {
    return undefined;
  }

  return new Date(parsed).toISOString();
};

const normalizeTargets = (value: unknown): MutedWordTarget[] | null => {
  if (!Array.isArray(value)) {
    return null;
  }

  const unique = new Set<MutedWordTarget>();

  for (const item of value) {
    if (!isMutedWordTarget(item)) {
      return null;
    }

    unique.add(item);
  }

  unique.add("tag");

  return unique.size > 0 ? [...unique] : null;
};

const mapMutedWord = (row: MutedWordRow) => ({
  actorTarget: row.actor_target,
  createdAt: row.created_at,
  expiresAt: row.expires_at,
  id: row.id,
  targets: row.targets,
  value: row.value
});

const listMutedWords = async (
  supabase: ReturnType<typeof createClient>,
  accountAddress: string
) => {
  const { data, error } = await supabase
    .from("muted_words")
    .select("id,value,targets,actor_target,expires_at,created_at")
    .eq("account_address", accountAddress)
    .order("created_at", { ascending: false });

  if (error) {
    return { error: error.message, words: null };
  }

  return {
    error: null,
    words: ((data ?? []) as MutedWordRow[]).map(mapMutedWord)
  };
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

  let body: MutedWordsBody;

  try {
    body = (await request.json()) as MutedWordsBody;
  } catch {
    return jsonResponse(400, { message: "Invalid JSON body" });
  }

  if (!isMutedWordsAction(body.action)) {
    return jsonResponse(400, { message: "Invalid action" });
  }

  const accessToken = extractLensAccessToken(request);

  if (!accessToken) {
    return jsonResponse(401, {
      code: "missing_lens_token",
      message: "Missing Lens access token"
    });
  }

  const account = await resolveAccountAddressFromAccessToken(accessToken);

  if (!account) {
    return jsonResponse(401, {
      code: "invalid_token",
      message: "Invalid or expired access token"
    });
  }

  const accountAddress = normalizeReferralAddress(account);
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  if (body.action === "list") {
    const listed = await listMutedWords(supabase, accountAddress);

    if (listed.error) {
      return jsonResponse(500, {
        error: listed.error,
        message: "Failed to load muted words"
      });
    }

    return jsonResponse(200, { words: listed.words });
  }

  if (body.action === "add") {
    const sanitizedValue = sanitizeMutedWordValue(body.value ?? "");
    const targets = normalizeTargets(body.targets);
    const actorTarget = isActorTarget(body.actorTarget)
      ? body.actorTarget
      : "all";
    const expiresAt = parseExpiresAt(body.expiresAt);

    if (!sanitizedValue || sanitizedValue.length > MAX_VALUE_LENGTH) {
      return jsonResponse(400, {
        code: "invalid_value",
        message: "Please enter a valid word, tag, or phrase to mute"
      });
    }

    if (!targets) {
      return jsonResponse(400, { message: "Invalid targets" });
    }

    if (body.expiresAt !== undefined && body.expiresAt !== null && !expiresAt) {
      return jsonResponse(400, { message: "Invalid expiry" });
    }

    const { count, error: countError } = await supabase
      .from("muted_words")
      .select("id", { count: "exact", head: true })
      .eq("account_address", accountAddress);

    if (countError) {
      return jsonResponse(500, {
        error: countError.message,
        message: "Failed to save muted word"
      });
    }

    if ((count ?? 0) >= MAX_MUTED_WORDS) {
      return jsonResponse(400, {
        code: "limit_reached",
        message: "You can mute up to 100 words"
      });
    }

    const { error: insertError } = await supabase.from("muted_words").insert({
      account_address: accountAddress,
      actor_target: actorTarget,
      expires_at: expiresAt ?? null,
      targets,
      value: sanitizedValue
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return jsonResponse(409, {
          code: "duplicate",
          message: "That word is already muted"
        });
      }

      return jsonResponse(500, {
        error: insertError.message,
        message: "Failed to save muted word"
      });
    }

    const listed = await listMutedWords(supabase, accountAddress);

    if (listed.error) {
      return jsonResponse(500, {
        error: listed.error,
        message: "Failed to load muted words"
      });
    }

    return jsonResponse(201, { words: listed.words });
  }

  if (body.action === "update") {
    const id = body.id?.trim() ?? "";
    const expiresAt = parseExpiresAt(body.expiresAt);

    if (!id) {
      return jsonResponse(400, { message: "Missing muted word id" });
    }

    if (body.expiresAt !== undefined && body.expiresAt !== null && !expiresAt) {
      return jsonResponse(400, { message: "Invalid expiry" });
    }

    if (body.expiresAt === undefined) {
      return jsonResponse(400, { message: "Missing expiry" });
    }

    const { data, error: updateError } = await supabase
      .from("muted_words")
      .update({ expires_at: expiresAt ?? null })
      .eq("account_address", accountAddress)
      .eq("id", id)
      .select("id");

    if (updateError) {
      return jsonResponse(500, {
        error: updateError.message,
        message: "Failed to update muted word"
      });
    }

    if (!data?.length) {
      return jsonResponse(404, { message: "Muted word not found" });
    }

    const listed = await listMutedWords(supabase, accountAddress);

    if (listed.error) {
      return jsonResponse(500, {
        error: listed.error,
        message: "Failed to load muted words"
      });
    }

    return jsonResponse(200, { words: listed.words });
  }

  const id = body.id?.trim() ?? "";

  if (!id) {
    return jsonResponse(400, { message: "Missing muted word id" });
  }

  const { data, error: deleteError } = await supabase
    .from("muted_words")
    .delete()
    .eq("account_address", accountAddress)
    .eq("id", id)
    .select("id");

  if (deleteError) {
    return jsonResponse(500, {
      error: deleteError.message,
      message: "Failed to remove muted word"
    });
  }

  if (!data?.length) {
    return jsonResponse(404, { message: "Muted word not found" });
  }

  const listed = await listMutedWords(supabase, accountAddress);

  if (listed.error) {
    return jsonResponse(500, {
      error: listed.error,
      message: "Failed to load muted words"
    });
  }

  return jsonResponse(200, { words: listed.words });
});
