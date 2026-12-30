import { ORB_SPONSOR_URL } from "@/data/constants";
import { endHeySession } from "@/helpers/endHeySession";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import { refreshTokens } from "@/helpers/tokenManager";
import type {
  Eip712TransactionRequest,
  Eip1559TransactionRequest
} from "@/indexer/generated";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";

const ORB_LOG = "[Hey OrbSponsor]";

export interface OrbSponsorTransactionInput {
  amount: string;
  chainId: number;
  data: string;
  from: string;
  to: string;
}

export interface OrbSponsoredTransaction {
  amount: string;
  chainId: number;
  data: string;
  gasLimit: number;
  gasPerPubdata: string;
  maxFeePerGas: string;
  maxPriorityFeePerGas: string;
  nonce: number;
  paymaster: string;
  paymasterInput: string;
  to: string;
}

interface OrbSponsorSuccessResponse {
  data?: {
    transactions?: OrbSponsoredTransaction[];
    type?: string;
  };
  msg?: string;
  status?: string;
}

type OrbSponsorRequestResult =
  | { expiredAuth: true; msg?: string; ok: false }
  | { deterministic: true; msg?: string; ok: false }
  | { msg?: string; ok: false; retryable: boolean }
  | { ok: true; sponsored: OrbSponsoredTransaction };

/**
 * Orb rejects a transaction it already simulated and knows will revert. The
 * answer cannot change between attempts, so the request must not be repeated:
 * that is what produced the duplicated 400s in the console.
 */
export class OrbDeterministicRejectionError extends Error {
  readonly orbMessage?: string;

  constructor(msg?: string) {
    super(`Orb rejected sponsorship: ${msg ?? "transaction will fail"}`);
    this.name = "OrbDeterministicRejectionError";
    this.orbMessage = msg;
  }
}

export const isOrbDeterministicRejectionError = (
  error: unknown
): error is OrbDeterministicRejectionError =>
  error instanceof OrbDeterministicRejectionError;

const DETERMINISTIC_REJECTION_PATTERNS = [
  "transaction will fail",
  "would revert",
  "simulation failed",
  "execution reverted"
];

/**
 * `status: "FAILED"` on a 4xx (other than auth/quota) means Orb simulated the
 * call and refused it. 5xx and timeouts stay retryable.
 */
export const isDeterministicOrbRejection = (
  httpStatus: number,
  status: string | undefined,
  msg: string | undefined
): boolean => {
  if (status !== "FAILED") {
    return false;
  }

  if (httpStatus >= 500 || httpStatus === 408 || httpStatus === 429) {
    return false;
  }

  const message = msg?.toLowerCase() ?? "";

  return DETERMINISTIC_REJECTION_PATTERNS.some((pattern) =>
    message.includes(pattern)
  );
};

/**
 * Only a real blip is worth another attempt. 429 is excluded on purpose: Orb
 * enforces an hourly per-IP sponsorship quota, so an immediate retry cannot
 * succeed and just adds latency before the fallback.
 */
const isRetryableOrbFailure = (httpStatus: number): boolean =>
  httpStatus >= 500 || httpStatus === 408;

/**
 * After a quota rejection, skip Orb for a minute. Hammering a per-hour quota only
 * burns requests and delays every action in the session.
 */
const ORB_QUOTA_BACKOFF_MS = 60_000;

let orbQuotaBlockedUntilMs = 0;

const isOrbQuotaBlocked = (): boolean => Date.now() < orbQuotaBlockedUntilMs;

const markOrbQuotaBlocked = (): void => {
  orbQuotaBlockedUntilMs = Date.now() + ORB_QUOTA_BACKOFF_MS;
};

const isExpiredAuthResponse = (
  httpStatus: number,
  body: OrbSponsorSuccessResponse
): boolean => {
  if (httpStatus === 401) {
    return true;
  }

  const message = body.msg?.toLowerCase() ?? "";
  return body.status === "FAILED" && message.includes("expired auth");
};

/**
 * Orb can hang; without a timeout the whole action stalls with no feedback.
 * Treated as retryable because a timeout says nothing about the quota.
 */
const ORB_REQUEST_TIMEOUT_MS = 8_000;

const requestOrbSponsor = async (
  input: OrbSponsorTransactionInput,
  accessToken: string
): Promise<OrbSponsorRequestResult> => {
  let response: Response;

  try {
    response = await fetch(ORB_SPONSOR_URL, {
      body: JSON.stringify({
        transactions: [input],
        type: "TRANSACTIONS"
      }),
      headers: {
        "Content-Type": "application/json",
        "X-Access-Token": accessToken
      },
      method: "POST",
      signal: AbortSignal.timeout(ORB_REQUEST_TIMEOUT_MS)
    });
  } catch (error) {
    console.warn("[Hey OrbSponsor] Network or CORS error", {
      ...formatUnknownErrorForLog(error)
    });
    return { ok: false, retryable: true };
  }

  let body: OrbSponsorSuccessResponse;
  try {
    body = (await response.json()) as OrbSponsorSuccessResponse;
  } catch {
    console.error("[Hey OrbSponsor] Invalid JSON response", {
      status: response.status,
      statusText: response.statusText
    });
    return { ok: false, retryable: isRetryableOrbFailure(response.status) };
  }

  if (isExpiredAuthResponse(response.status, body)) {
    console.warn("[Hey OrbSponsor] Expired auth", {
      msg: body.msg,
      status: response.status
    });
    return { expiredAuth: true, msg: body.msg, ok: false };
  }

  if (!response.ok || body.status !== "SUCCESS") {
    const isQuotaRejection =
      response.status === 429 ||
      (body.msg?.toLowerCase().includes("sponsorship limit") ?? false);

    if (isQuotaRejection) {
      markOrbQuotaBlocked();
    }

    if (isDeterministicOrbRejection(response.status, body.status, body.msg)) {
      console.warn(
        `${ORB_LOG} Sponsorship refused — transaction would revert; not retrying`,
        {
          msg: body.msg,
          status: response.status
        }
      );
      return { deterministic: true, msg: body.msg, ok: false };
    }

    console.warn(
      `${ORB_LOG} ${isQuotaRejection ? "Sponsorship quota reached" : "Request rejected"}`,
      {
        msg: body.msg,
        status: body.status,
        statusCode: response.status
      }
    );
    return {
      msg: body.msg,
      ok: false,
      retryable: isRetryableOrbFailure(response.status)
    };
  }

  const sponsored = body.data?.transactions?.[0];
  if (!sponsored) {
    console.error("[Hey OrbSponsor] Missing sponsored transaction in response");
    return { ok: false, retryable: false };
  }

  return { ok: true, sponsored };
};

const refreshAccessTokenForOrb = async (): Promise<string | null> => {
  const { refreshToken } = hydrateAuthTokens();

  if (!refreshToken) {
    endHeySession({ reloadTabs: false });
    return null;
  }

  try {
    return await refreshTokens(refreshToken);
  } catch (error) {
    console.error("[Hey OrbSponsor] Token refresh failed", error);
    endHeySession({ reloadTabs: false });
    return null;
  }
};

const ORB_SPONSOR_ATTEMPTS = 3;
const ORB_RETRY_BASE_DELAY_MS = 400;

const waitForOrbRetry = (attempt: number): Promise<void> =>
  new Promise((resolve) => {
    window.setTimeout(resolve, ORB_RETRY_BASE_DELAY_MS * attempt);
  });

const sponsorTransactionViaOrb = async (
  input: OrbSponsorTransactionInput
): Promise<OrbSponsoredTransaction | null> => {
  if (isOrbQuotaBlocked()) {
    console.info(`${ORB_LOG} Skipping sponsorship: recent quota rejection`);
    return null;
  }

  let accessToken = await refreshAccessTokenForOrb();

  if (!accessToken) {
    return null;
  }

  for (let attempt = 1; attempt <= ORB_SPONSOR_ATTEMPTS; attempt += 1) {
    const result = await requestOrbSponsor(input, accessToken);

    if (result.ok) {
      return result.sponsored;
    }

    if ("expiredAuth" in result && result.expiredAuth) {
      accessToken = await refreshAccessTokenForOrb();

      if (!accessToken) {
        return null;
      }

      continue;
    }

    if ("deterministic" in result && result.deterministic) {
      throw new OrbDeterministicRejectionError(result.msg);
    }

    const canRetry =
      "retryable" in result &&
      result.retryable &&
      attempt < ORB_SPONSOR_ATTEMPTS;

    if (!canRetry) {
      return null;
    }

    console.info(`${ORB_LOG} Retrying sponsorship`, {
      attempt,
      msg: result.msg
    });
    await waitForOrbRetry(attempt);
  }

  return null;
};

export const orbInputFromLensRaw = (
  raw: Eip1559TransactionRequest | Eip712TransactionRequest
): OrbSponsorTransactionInput => ({
  amount: String(raw.value),
  chainId: raw.chainId,
  data: raw.data,
  from: raw.from,
  to: raw.to
});

export default sponsorTransactionViaOrb;
