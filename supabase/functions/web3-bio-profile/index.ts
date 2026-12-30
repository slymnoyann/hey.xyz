import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import {
  clientIpFromRequest,
  consumeEdgeRateLimit,
  hashRateLimitKeyPart,
  rateLimitedJsonResponse
} from "../_shared/edgeRateLimit.ts";

const WEB3_BIO_PROFILE_URL = "https://api.web3.bio/profile";
const WEB3_BIO_TIMEOUT_MS = 8_000;
const RATE_LIMIT = 40;
const RATE_WINDOW_SECONDS = 60;
const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "accept, authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

interface Web3BioProfileIdentity {
  address?: unknown;
  avatar?: unknown;
  displayName?: unknown;
  identity?: unknown;
  platform?: unknown;
}

interface LensIdentityPayload {
  address: string;
  avatar?: string;
  displayName?: string;
  identity: string;
}

const jsonResponse = (status: number, payload: Record<string, unknown>) =>
  new Response(JSON.stringify(payload), {
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    },
    status
  });

const normalizeOwner = (value: string | null): string | null => {
  if (!value) {
    return null;
  }

  const trimmed = value.trim().toLowerCase();

  if (!EVM_ADDRESS_PATTERN.test(trimmed)) {
    return null;
  }

  return trimmed;
};

const asOptionalString = (value: unknown): string | undefined => {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const parseLensIdentities = (payload: unknown): LensIdentityPayload[] => {
  if (!Array.isArray(payload)) {
    return [];
  }

  const lens: LensIdentityPayload[] = [];
  const seen = new Set<string>();

  for (const entry of payload as Web3BioProfileIdentity[]) {
    if (entry?.platform !== "lens") {
      continue;
    }

    const identity = asOptionalString(entry.identity);
    const address = asOptionalString(entry.address)?.toLowerCase();

    if (!identity || !address || !EVM_ADDRESS_PATTERN.test(address)) {
      continue;
    }

    const dedupeKey = address;

    if (seen.has(dedupeKey)) {
      continue;
    }

    seen.add(dedupeKey);

    const displayName = asOptionalString(entry.displayName);
    const avatar = asOptionalString(entry.avatar);

    lens.push({
      address,
      identity,
      ...(displayName ? { displayName } : {}),
      ...(avatar ? { avatar } : {})
    });
  }

  return lens;
};

const fetchWeb3BioLensIdentities = async (
  owner: string,
  apiKey: string | null
): Promise<LensIdentityPayload[]> => {
  const headers: Record<string, string> = {
    Accept: "application/json"
  };

  if (apiKey) {
    headers["x-api-key"] = apiKey;
  }

  const response = await fetch(`${WEB3_BIO_PROFILE_URL}/${owner}`, {
    headers,
    method: "GET",
    signal: AbortSignal.timeout(WEB3_BIO_TIMEOUT_MS)
  });

  if (!response.ok) {
    console.error(
      "Web3.bio profile failed:",
      response.status,
      await response.text().catch(() => "")
    );
    return [];
  }

  const payload = await response.json().catch(() => null);
  return parseLensIdentities(payload);
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders, status: 204 });
  }

  if (request.method !== "GET") {
    return jsonResponse(405, { message: "Method not allowed" });
  }

  const owner = normalizeOwner(new URL(request.url).searchParams.get("owner"));

  if (!owner) {
    return jsonResponse(400, { message: "Invalid owner address" });
  }

  const apiKey = Deno.env.get("WEB3_BIO_API_KEY")?.trim() || null;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = JSON.parse(
    Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"
  )["mysecret"];

  if (supabaseUrl && serviceRoleKey) {
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const allowed = await consumeEdgeRateLimit(
      supabase,
      `web3-bio-profile:${await hashRateLimitKeyPart(clientIpFromRequest(request))}`,
      RATE_LIMIT,
      RATE_WINDOW_SECONDS
    );

    if (!allowed) {
      return rateLimitedJsonResponse(corsHeaders, RATE_WINDOW_SECONDS);
    }
  }

  try {
    const lens = await fetchWeb3BioLensIdentities(owner, apiKey);
    return jsonResponse(200, { lens });
  } catch (error) {
    console.error("Web3.bio profile request error:", error);
    return jsonResponse(200, { lens: [] });
  }
});
