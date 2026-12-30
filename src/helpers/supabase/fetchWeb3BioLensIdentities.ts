import { isCrawler } from "@/helpers/isCrawler";
import {
  getSupabaseConfig,
  getWeb3BioProfileFunctionUrl
} from "@/helpers/supabase/getSupabaseConfig";

export interface Web3BioLensIdentity {
  address: string;
  avatar?: string;
  displayName?: string;
  identity: string;
}

interface Web3BioProfileResponse {
  lens?: Web3BioLensIdentity[];
  message?: string;
}

const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

export const web3BioLensQueryKey = (owner: string) =>
  ["web3BioLens", owner.toLowerCase()] as const;

/** The site's own copy, one question a week per wallet for all visitors. */
const requestFromSite = async (
  owner: string,
  signal?: AbortSignal
): Promise<Web3BioProfileResponse | null> => {
  try {
    const response = await fetch(`/lens-identities.php?owner=${owner}`, {
      headers: { Accept: "application/json" },
      priority: "low",
      signal
    });

    // Local dev has no PHP and answers with the file itself.
    return response.ok
      ? ((await response.json()) as Web3BioProfileResponse)
      : null;
  } catch {
    return null;
  }
};

const requestFromFunction = async (
  owner: string,
  signal?: AbortSignal
): Promise<Web3BioProfileResponse> => {
  const config = getSupabaseConfig();
  const functionUrl = getWeb3BioProfileFunctionUrl();

  if (!config || !functionUrl) {
    return {};
  }

  const url = new URL(functionUrl);
  url.searchParams.set("owner", owner);

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${config.anonKey}`,
      apikey: config.anonKey
    },
    method: "GET",
    priority: "low",
    signal
  });

  return response.ok
    ? ((await response.json().catch(() => ({}))) as Web3BioProfileResponse)
    : {};
};

export const fetchWeb3BioLensIdentities = async (
  owner: string,
  signal?: AbortSignal
): Promise<Web3BioLensIdentity[]> => {
  const normalizedOwner = owner.trim().toLowerCase();

  // An extra on the profile that crawlers have no use for.
  if (!EVM_ADDRESS_PATTERN.test(normalizedOwner) || isCrawler()) {
    return [];
  }

  let payload = await requestFromSite(normalizedOwner, signal);

  if (!Array.isArray(payload?.lens) && !signal?.aborted) {
    payload = await requestFromFunction(normalizedOwner, signal);
  }

  if (!Array.isArray(payload?.lens)) {
    return [];
  }

  return payload.lens.filter(
    (entry): entry is Web3BioLensIdentity =>
      typeof entry?.identity === "string" &&
      typeof entry?.address === "string" &&
      EVM_ADDRESS_PATTERN.test(entry.address.toLowerCase())
  );
};
