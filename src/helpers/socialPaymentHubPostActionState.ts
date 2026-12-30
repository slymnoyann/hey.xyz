import type { Address, Hex, Log, PublicClient } from "viem";
import { pad, toHex } from "viem";
import { CONTRACTS } from "@/data/contracts";
import { ACTION_HUB_POST_ACTION_EXECUTED_TOPIC0 } from "@/helpers/socialPaymentHubExecutedPostIds";
import { SOCIAL_PAYMENT_MODULE_FIRST_BLOCK } from "@/helpers/socialPaymentSettlementWeiMap";

export const ACTION_HUB_POST_ACTION_CONFIGURED_TOPIC0 =
  "0x3b58f894f2187416098444d0add25e0c7dd46363750b60dadf07eafb28dbcaf5" as const;

export const ACTION_HUB_POST_ACTION_RECONFIGURED_TOPIC0 =
  "0xe589ea1b0819aaa34cf37b61486b736baa75066e99264b480669729836d6b50d" as const;

const feedAddressFromHubEventData = (data: Hex | undefined): string | null => {
  if (data === undefined || data.length < 66) {
    return null;
  }

  return `0x${data.slice(26, 66)}`.toLowerCase();
};

const hubLogMatchesPublication = (
  log: { data: Hex; topics: readonly Hex[] },
  feedAddress: Address,
  publicationId: bigint
): boolean => {
  const moduleTopic = pad(CONTRACTS.socialPaymentAction, {
    size: 32
  }).toLowerCase();

  if (log.topics[1]?.toLowerCase() !== moduleTopic) {
    return false;
  }

  const postIdTopic = log.topics[3];
  if (postIdTopic === undefined) {
    return false;
  }

  try {
    if (BigInt(postIdTopic) !== publicationId) {
      return false;
    }
  } catch {
    return false;
  }

  const feed = feedAddressFromHubEventData(log.data);
  return feed === feedAddress.toLowerCase();
};

interface SocialPaymentHubPostActionState {
  configured: boolean;
  executed: boolean;
}

export const readSocialPaymentHubPostActionState = async (
  publicClient: PublicClient,
  feedAddress: Address,
  publicationId: bigint,
  fromBlock = SOCIAL_PAYMENT_MODULE_FIRST_BLOCK
): Promise<SocialPaymentHubPostActionState> => {
  const moduleTopic = pad(CONTRACTS.socialPaymentAction, { size: 32 });
  const postIdTopic = pad(toHex(publicationId), { size: 32 });

  const logs = (await publicClient.request({
    method: "eth_getLogs",
    params: [
      {
        address: CONTRACTS.actionHub,
        fromBlock: toHex(fromBlock),
        toBlock: "latest",
        topics: [
          [
            ACTION_HUB_POST_ACTION_CONFIGURED_TOPIC0,
            ACTION_HUB_POST_ACTION_RECONFIGURED_TOPIC0,
            ACTION_HUB_POST_ACTION_EXECUTED_TOPIC0
          ],
          moduleTopic,
          null,
          postIdTopic
        ]
      }
    ]
  })) as Log[];

  let configured = false;
  let executed = false;

  for (const log of logs) {
    if (!hubLogMatchesPublication(log, feedAddress, publicationId)) {
      continue;
    }

    const topic0 = log.topics[0]?.toLowerCase();

    if (
      topic0 === ACTION_HUB_POST_ACTION_CONFIGURED_TOPIC0.toLowerCase() ||
      topic0 === ACTION_HUB_POST_ACTION_RECONFIGURED_TOPIC0.toLowerCase()
    ) {
      configured = true;
    }

    if (topic0 === ACTION_HUB_POST_ACTION_EXECUTED_TOPIC0.toLowerCase()) {
      executed = true;
    }
  }

  return { configured, executed };
};
