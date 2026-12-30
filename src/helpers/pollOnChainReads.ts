import { type Address, isAddress } from "viem";
import { LENS_GLOBAL_FEED } from "@/data/constants";
import { CONTRACTS } from "@/data/contracts";
import { getLazyLensPublicClient } from "@/helpers/lazyLensPublicClient";
import { POLL_ACTION_READ_ABI } from "@/helpers/pollActionAbi";

interface PollOptionView {
  myVote: boolean;
  option: string;
  voteCount: number;
  votePercentage: number;
}

export interface PollView {
  allowMultipleAnswers: boolean;
  endTimestamp: number;
  hasVoted: boolean;
  isActive: boolean;
  options: PollOptionView[];
  totalVotes: number;
}

interface PollReadInput {
  feed?: null | string;
  postId: string;
  voter?: null | string;
}

const asAddress = (value: string | undefined, fallback: Address): Address => {
  if (value && isAddress(value)) {
    return value;
  }

  return fallback;
};

const toNumber = (value: bigint | number | undefined): number => {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "bigint") {
    return Number(value);
  }

  return 0;
};

const emptyPoll = (): PollView => ({
  allowMultipleAnswers: false,
  endTimestamp: 0,
  hasVoted: false,
  isActive: false,
  options: [],
  totalVotes: 0
});

const buildMyVotes = (input: {
  allowMultipleAnswers: boolean;
  hasVoted: boolean;
  optionCount: number;
  votedOption: number | null;
  votedOptions: boolean[];
}): boolean[] => {
  const { optionCount } = input;
  const blank = Array.from({ length: optionCount }, () => false);

  if (!input.hasVoted || optionCount === 0) {
    return blank;
  }

  if (input.allowMultipleAnswers && input.votedOptions.length > 0) {
    return blank.map((_, index) => Boolean(input.votedOptions[index]));
  }

  if (input.votedOption === null) {
    return blank;
  }

  return blank.map((_, index) => index === input.votedOption);
};

const resolvePollFeedAddress = (feed?: null | string): Address =>
  asAddress(feed ?? undefined, LENS_GLOBAL_FEED);

export const readPoll = async (
  input: PollReadInput
): Promise<PollView | null> => {
  const postId = (() => {
    try {
      return BigInt(input.postId);
    } catch {
      return null;
    }
  })();

  if (postId === null) {
    return null;
  }

  const feed = resolvePollFeedAddress(input.feed);
  const voter = input.voter && isAddress(input.voter) ? input.voter : undefined;
  const client = await getLazyLensPublicClient();
  const contract = {
    abi: POLL_ACTION_READ_ABI,
    address: CONTRACTS.pollVoteAction
  } as const;

  const contracts = [
    {
      ...contract,
      args: [feed, postId] as const,
      functionName: "getOptions" as const
    },
    {
      ...contract,
      args: [feed, postId] as const,
      functionName: "getVoteCounts" as const
    },
    {
      ...contract,
      args: [feed, postId] as const,
      functionName: "getPollEndTimestamp" as const
    },
    {
      ...contract,
      args: [feed, postId] as const,
      functionName: "getAllowMultipleAnswers" as const
    },
    ...(voter
      ? [
          {
            ...contract,
            args: [feed, postId, voter] as const,
            functionName: "hasVoted" as const
          },
          {
            ...contract,
            args: [feed, postId, voter] as const,
            functionName: "getVotedOption" as const
          },
          {
            ...contract,
            args: [feed, postId, voter] as const,
            functionName: "getVotedOptions" as const
          }
        ]
      : [])
  ];

  try {
    const results = await client.multicall({
      allowFailure: true,
      contracts
    });

    const optionsResult = results[0];
    const voteCountsResult = results[1];
    const endTimestampResult = results[2];
    const allowMultipleResult = results[3];

    if (
      optionsResult?.status !== "success" ||
      voteCountsResult?.status !== "success" ||
      endTimestampResult?.status !== "success" ||
      allowMultipleResult?.status !== "success"
    ) {
      return null;
    }

    const optionLabels = optionsResult.result as string[];
    if (!optionLabels.length) {
      return emptyPoll();
    }

    const voteCounts = (voteCountsResult.result as readonly bigint[]).map(
      (count) => toNumber(count)
    );
    const endTimestamp = toNumber(endTimestampResult.result as bigint);
    const allowMultipleAnswers = Boolean(allowMultipleResult.result);
    const totalVotes = voteCounts.reduce((sum, count) => sum + count, 0);
    const hasVoted =
      voter && results[4]?.status === "success"
        ? Boolean(results[4].result)
        : false;
    const votedOption =
      voter && results[5]?.status === "success"
        ? toNumber(results[5].result as number | bigint)
        : null;
    const votedOptions =
      voter && results[6]?.status === "success"
        ? [...(results[6].result as readonly boolean[])]
        : [];

    const myVotes = buildMyVotes({
      allowMultipleAnswers,
      hasVoted,
      optionCount: optionLabels.length,
      votedOption,
      votedOptions
    });

    const options: PollOptionView[] = optionLabels.map((option, index) => {
      const voteCount = voteCounts[index] ?? 0;

      return {
        myVote: Boolean(myVotes[index]),
        option,
        voteCount,
        votePercentage:
          totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0
      };
    });

    return {
      allowMultipleAnswers,
      endTimestamp,
      hasVoted,
      isActive: Math.floor(Date.now() / 1000) < endTimestamp,
      options,
      totalVotes
    };
  } catch (error) {
    console.error("[Hey Poll] readPoll failed", error);
    return null;
  }
};

export const getPollVoteErrorKind = (
  error: unknown
): "alreadyVoted" | "expired" | "failed" | "insufficientGas" => {
  const message =
    error instanceof Error
      ? `${error.message} ${String((error as { details?: string }).details ?? "")}`
      : String(error);
  const normalized = message.toLowerCase();

  if (normalized.includes("already voted")) {
    return "alreadyVoted";
  }

  if (normalized.includes("poll expired")) {
    return "expired";
  }

  /**
   * A sponsored vote should never cost the reader gas, so this message means
   * the sponsorship leg failed and the node asked the signer to pay instead.
   * Reporting it as a plain failure hides the one useful instruction: retry.
   */
  if (normalized.includes("insufficient funds")) {
    return "insufficientGas";
  }

  return "failed";
};
