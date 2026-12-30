import type { QueryClient } from "@tanstack/react-query";
import type { Address } from "viem";
import { CONTRACTS } from "@/data/contracts";
import { getLazyLensPublicClient } from "@/helpers/lazyLensPublicClient";
import { PIN_POST_ACCOUNT_ACTION_READ_ABI } from "@/helpers/pinPostAccountActionAbi";

const HEX_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

const normalizePinPostAccountAddress = (address: string): string =>
  address.toLowerCase();

export const isPinPostAccountAddress = (value: unknown): value is Address =>
  typeof value === "string" && HEX_ADDRESS_PATTERN.test(value);

export const pinnedProfilePostQueryKey = (address: string) =>
  ["pinnedProfilePost", normalizePinPostAccountAddress(address)] as const;

export const pinPostActionConfiguredQueryKey = (address: string) =>
  ["pinPostActionConfigured", normalizePinPostAccountAddress(address)] as const;

export const readPinnedProfilePostId = async (
  address: Address
): Promise<bigint> => {
  const client = await getLazyLensPublicClient();

  return client.readContract({
    abi: PIN_POST_ACCOUNT_ACTION_READ_ABI,
    address: CONTRACTS.pinPostAccountAction,
    args: [address],
    functionName: "pinnedPosts"
  });
};

export const readPinPostActionConfigured = async (
  address: Address
): Promise<boolean> => {
  const client = await getLazyLensPublicClient();

  return client.readContract({
    abi: PIN_POST_ACCOUNT_ACTION_READ_ABI,
    address: CONTRACTS.pinPostAccountAction,
    args: [address],
    functionName: "isConfigured"
  });
};

export const setPinnedProfilePostIdCache = (
  queryClient: QueryClient,
  address: string,
  pinnedPostId: bigint
): void => {
  queryClient.setQueryData(pinnedProfilePostQueryKey(address), pinnedPostId);
};

export const setPinPostActionConfiguredCache = (
  queryClient: QueryClient,
  address: string,
  isConfigured: boolean
): void => {
  queryClient.setQueryData(
    pinPostActionConfiguredQueryKey(address),
    isConfigured
  );
};
