import { type Address, getAddress } from "npm:viem@2.21.54";
import {
  HEY_ORIGIN,
  HEY_USERNAME_NAMESPACE,
  LENS_GRAPHQL_URL
} from "./heyLensConstants.ts";

export const REFERRAL_ACCOUNTS_BULK_CHUNK = 50;

interface LensGraphqlError {
  message: string;
}

const lensFetch = async <T>(
  query: string,
  variables: Record<string, unknown>,
  accessToken?: string
): Promise<{ data: T | null; errors?: LensGraphqlError[]; ok: boolean }> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Origin: HEY_ORIGIN
  };

  if (accessToken) {
    headers["X-Access-Token"] = accessToken;
  }

  let response: Response;

  try {
    response = await fetch(LENS_GRAPHQL_URL, {
      body: JSON.stringify({ query, variables }),
      headers,
      method: "POST"
    });
  } catch {
    return { data: null, ok: false };
  }

  if (!response.ok) {
    return { data: null, ok: false };
  }

  const payload = (await response.json()) as {
    data?: T;
    errors?: LensGraphqlError[];
  };

  if (payload.errors?.length) {
    return { data: null, errors: payload.errors, ok: false };
  }

  return { data: payload.data ?? null, ok: true };
};

export const resolveAccountOwnerAddress = async (
  accountAddress: Address
): Promise<Address | null> => {
  const result = await lensFetch<{
    account?: { owner?: string | null } | null;
  }>(
    `
      query ReferralAccountOwner($request: AccountRequest!) {
        account(request: $request) {
          owner
        }
      }
    `,
    { request: { address: accountAddress } }
  );

  if (!result.ok || !result.data?.account?.owner) {
    return null;
  }

  try {
    return getAddress(result.data.account.owner);
  } catch {
    return null;
  }
};

export const normalizeReferrerLocalName = (value: string): string =>
  value.trim().toLowerCase();

export const resolveAccountAddressFromAccessToken = async (
  accessToken: string
): Promise<Address | null> => {
  const result = await lensFetch<{
    me?: {
      loggedInAs?: { account?: { address?: string | null } | null } | null;
    } | null;
  }>(
    `
      query ReferralMe {
        me {
          loggedInAs {
            ... on AccountManaged {
              account {
                address
              }
            }
            ... on AccountOwned {
              account {
                address
              }
            }
          }
        }
      }
    `,
    {},
    accessToken
  );

  if (!result.ok || !result.data?.me?.loggedInAs?.account?.address) {
    return null;
  }

  try {
    return getAddress(result.data.me.loggedInAs.account.address);
  } catch {
    return null;
  }
};

export const resolveAccountsBulkByLocalNames = async (
  localNames: readonly string[]
): Promise<Map<string, Address>> => {
  const resolved = new Map<string, Address>();

  if (localNames.length === 0) {
    return resolved;
  }

  const result = await lensFetch<{
    accountsBulk?: Array<{
      address?: string | null;
      username?: { localName?: string | null } | null;
    }>;
  }>(
    `
      query ReferralAccountsBulk($request: AccountsBulkRequest!) {
        accountsBulk(request: $request) {
          address
          username {
            localName
          }
        }
      }
    `,
    {
      request: {
        usernames: localNames.map((localName) => ({
          localName,
          namespace: HEY_USERNAME_NAMESPACE
        }))
      }
    }
  );

  if (!result.ok) {
    throw new Error("lens_unavailable");
  }

  for (const account of result.data?.accountsBulk ?? []) {
    const localName = account.username?.localName?.toLowerCase();
    if (!localName || !account.address) {
      continue;
    }

    try {
      resolved.set(localName, getAddress(account.address));
    } catch {
      //
    }
  }

  return resolved;
};

export const resolveAccountAddressByLocalName = async (
  localName: string
): Promise<Address | null> => {
  const map = await resolveAccountsBulkByLocalNames([localName]);
  return map.get(normalizeReferrerLocalName(localName)) ?? null;
};
