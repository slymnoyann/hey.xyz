import { encodeAbiParameters, type Hex, keccak256, stringToBytes } from "viem";
import { CONTRACTS } from "@/data/contracts";
import type {
  ConfigurePostActionRequest,
  ExecutePostActionRequest,
  PostActionConfigInput
} from "@/indexer/generated";

export const POLL_PARAM_OPTIONS = keccak256(
  stringToBytes("lens.param.options")
) as Hex;
export const POLL_PARAM_END_TIMESTAMP = keccak256(
  stringToBytes("lens.param.endTimestamp")
) as Hex;
export const POLL_PARAM_ALLOW_MULTIPLE_ANSWERS = keccak256(
  stringToBytes("lens.param.allowMultipleAnswers")
) as Hex;
export const POLL_PARAM_VOTE_OPTIONS = keccak256(
  stringToBytes("lens.param.voteOptions")
) as Hex;

export interface PollCreateParams {
  allowMultipleAnswers: boolean;
  endTimestamp: number;
  options: string[];
}

const buildPollRawParams = (
  poll: PollCreateParams
): Array<{ data: Hex; key: Hex }> => [
  {
    data: encodeAbiParameters(
      [{ type: "uint72" }],
      [BigInt(poll.endTimestamp)]
    ),
    key: POLL_PARAM_END_TIMESTAMP
  },
  {
    data: encodeAbiParameters([{ type: "bool" }], [poll.allowMultipleAnswers]),
    key: POLL_PARAM_ALLOW_MULTIPLE_ANSWERS
  },
  {
    data: encodeAbiParameters([{ type: "string[]" }], [poll.options]),
    key: POLL_PARAM_OPTIONS
  }
];

const buildPollVoteRawParams = (
  optionIndices: number[]
): Array<{ data: Hex; key: Hex }> => {
  if (!optionIndices.length) {
    throw new Error("pollOptions must be a non-empty array of option indices");
  }

  return [
    {
      data: encodeAbiParameters([{ type: "uint8[]" }], [optionIndices]),
      key: POLL_PARAM_VOTE_OPTIONS
    }
  ];
};

export const buildPollActionConfig = (
  poll: PollCreateParams
): PostActionConfigInput => ({
  unknown: {
    address: CONTRACTS.pollVoteAction,
    params: buildPollRawParams(poll).map((pair) => ({
      raw: { data: pair.data, key: pair.key }
    }))
  }
});

export const buildConfigurePollActionRequest = (
  postId: string,
  poll: PollCreateParams
): ConfigurePostActionRequest => ({
  params: buildPollActionConfig(poll),
  post: postId
});

export const buildExecutePollVoteRequest = (
  postId: string,
  optionIndices: number[]
): ExecutePostActionRequest => ({
  action: {
    unknown: {
      address: CONTRACTS.pollVoteAction,
      params: buildPollVoteRawParams(optionIndices)
    }
  },
  post: postId
});

export const pollVoteHubKeyValues = (
  optionIndices: number[]
): Array<{ key: Hex; value: Hex }> =>
  buildPollVoteRawParams(optionIndices).map((pair) => ({
    key: pair.key,
    value: pair.data
  }));

export const pollConfigureHubKeyValues = (
  poll: PollCreateParams
): Array<{ key: Hex; value: Hex }> =>
  buildPollRawParams(poll).map((pair) => ({
    key: pair.key,
    value: pair.data
  }));
