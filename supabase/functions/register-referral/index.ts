import { createClient } from "npm:@supabase/supabase-js@2.49.8";
import { assertRefereeAuthorizedByAccessToken } from "../_shared/referralAuth.ts";
import {
  normalizeReferrerLocalName,
  resolveAccountAddressByLocalName
} from "../_shared/referralLens.ts";
import {
  assertValidAddress,
  isActivePremium,
  isSameReferralAddress,
  normalizeReferralAddress
} from "../_shared/referralPremium.ts";

const LENS_ACCESS_TOKEN_HEADER = "X-Lens-Access-Token";

const corsHeaders = {
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-lens-access-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Origin": "*"
};

interface RegisterReferralBody {
  refereeAddress?: string;
  referrerLocalName?: string;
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
  const serviceRoleKey = JSON.parse(
    Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}"
  )["mysecret"];

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { message: "Supabase service is not configured" });
  }

  let body: RegisterReferralBody;

  try {
    body = (await request.json()) as RegisterReferralBody;
  } catch {
    return jsonResponse(400, { message: "Invalid JSON body" });
  }

  const refereeAddressRaw = body.refereeAddress?.trim() ?? "";
  const referrerLocalName = normalizeReferrerLocalName(
    body.referrerLocalName ?? ""
  );

  if (!referrerLocalName) {
    return jsonResponse(400, {
      code: "invalid_referrer",
      message: "Referrer username is required"
    });
  }

  const refereeAddress = assertValidAddress(refereeAddressRaw);

  if (!refereeAddress) {
    return jsonResponse(400, { message: "Invalid referee address" });
  }

  const accessToken = extractLensAccessToken(request);

  if (!accessToken) {
    return jsonResponse(401, {
      code: "missing_lens_token",
      message: "Missing Lens access token"
    });
  }

  const isAuthorized = await assertRefereeAuthorizedByAccessToken(
    accessToken,
    refereeAddress
  );

  if (!isAuthorized) {
    return jsonResponse(401, {
      code: "invalid_token",
      message: "Invalid or expired access token"
    });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const normalizedReferee = normalizeReferralAddress(refereeAddress);

  const { data: existing } = await supabase
    .from("referral_registrations")
    .select("id")
    .eq("referee_address", normalizedReferee)
    .maybeSingle();

  if (existing?.id) {
    return jsonResponse(409, { message: "Referral already registered" });
  }

  let referrerAddress: string | null = null;
  let lensUnavailable = false;

  try {
    const resolved = await resolveAccountAddressByLocalName(referrerLocalName);
    referrerAddress = resolved ? normalizeReferralAddress(resolved) : null;
  } catch {
    lensUnavailable = true;
  }

  if (lensUnavailable) {
    const { error: insertError } = await supabase
      .from("referral_registrations")
      .insert({
        referee_address: normalizedReferee,
        referrer_local_name: referrerLocalName,
        status: "pending_resolver"
      });

    if (insertError) {
      if (insertError.code === "23505") {
        return jsonResponse(409, { message: "Referral already registered" });
      }

      return jsonResponse(500, {
        error: insertError.message,
        message: "Failed to register referral"
      });
    }

    return jsonResponse(201, {
      message: "Referral registered; referrer resolution pending",
      status: "pending_resolver"
    });
  }

  if (!referrerAddress) {
    return jsonResponse(400, {
      code: "invalid_referrer",
      message: "Referrer username not found"
    });
  }

  if (isSameReferralAddress(referrerAddress, normalizedReferee)) {
    return jsonResponse(400, {
      code: "self_referral",
      message: "Self-referral is not allowed"
    });
  }

  const isPremium = await isActivePremium(supabase, referrerAddress);

  if (!isPremium) {
    return jsonResponse(403, {
      code: "referrer_not_premium",
      message: "Referrer must be an active Basic, Pro, or Ultra member"
    });
  }

  const { error: insertError } = await supabase
    .from("referral_registrations")
    .insert({
      referee_address: normalizedReferee,
      referrer_address: referrerAddress,
      referrer_local_name: referrerLocalName,
      resolved_at: new Date().toISOString(),
      status: "pending"
    });

  if (insertError) {
    if (insertError.code === "23505") {
      return jsonResponse(409, { message: "Referral already registered" });
    }

    return jsonResponse(500, {
      error: insertError.message,
      message: "Failed to register referral"
    });
  }

  return jsonResponse(201, {
    message: "Referral registered",
    status: "pending"
  });
});
