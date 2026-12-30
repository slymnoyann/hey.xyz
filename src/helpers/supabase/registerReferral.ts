import { getAddress } from "viem";
import {
  getRegisterReferralFunctionUrl,
  getSupabaseConfig
} from "@/helpers/supabase/getSupabaseConfig";

interface RegisterReferralInput {
  onboardingToken: string;
  refereeAddress: string;
  referrerLocalName: string;
}

interface RegisterReferralResult {
  ok: boolean;
  status?: string;
  code?: string;
}

const REGISTER_REFERRAL_BACKOFF_MS = [1000, 2000, 4000] as const;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export const registerReferral = async (
  input: RegisterReferralInput
): Promise<RegisterReferralResult> => {
  const config = getSupabaseConfig();
  const functionUrl = getRegisterReferralFunctionUrl();

  if (!config || !functionUrl) {
    return { ok: false };
  }

  let refereeAddress: string;

  try {
    refereeAddress = getAddress(input.refereeAddress).toLowerCase();
  } catch {
    return { ok: false };
  }

  const referrerLocalName = input.referrerLocalName.trim().toLowerCase();

  if (!referrerLocalName || !input.onboardingToken.trim()) {
    return { ok: false };
  }

  const body = JSON.stringify({
    refereeAddress,
    referrerLocalName
  });

  for (
    let attempt = 0;
    attempt < REGISTER_REFERRAL_BACKOFF_MS.length;
    attempt += 1
  ) {
    const response = await fetch(functionUrl, {
      body,
      headers: {
        Authorization: `Bearer ${config.anonKey}`,
        apikey: config.anonKey,
        "Content-Type": "application/json",
        "X-Lens-Access-Token": input.onboardingToken
      },
      method: "POST"
    });

    if (response.status === 201) {
      const payload = (await response.json()) as { status?: string };
      return { ok: true, status: payload.status };
    }

    if (response.status === 403) {
      const payload = (await response.json()) as { code?: string };
      return {
        code: payload.code ?? "forbidden",
        ok: false
      };
    }

    if (response.status === 409) {
      return { ok: true, status: "duplicate" };
    }

    if (response.status === 400) {
      const payload = (await response.json()) as { code?: string };
      return { code: payload.code ?? "invalid_referrer", ok: false };
    }

    const shouldRetry =
      response.status === 401 ||
      response.status >= 500 ||
      response.status === 429;

    if (!shouldRetry || attempt === REGISTER_REFERRAL_BACKOFF_MS.length - 1) {
      return { ok: false };
    }

    await sleep(REGISTER_REFERRAL_BACKOFF_MS[attempt]);
  }

  return { ok: false };
};
