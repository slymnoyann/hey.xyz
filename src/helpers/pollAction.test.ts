import { keccak256, stringToBytes } from "viem";
import { describe, expect, it } from "vitest";
import { CONTRACTS } from "@/data/contracts";
import {
  buildConfigurePollActionRequest,
  buildExecutePollVoteRequest,
  buildPollActionConfig,
  POLL_PARAM_ALLOW_MULTIPLE_ANSWERS,
  POLL_PARAM_END_TIMESTAMP,
  POLL_PARAM_OPTIONS,
  POLL_PARAM_VOTE_OPTIONS
} from "@/helpers/pollAction";
import {
  isPollActionModuleAddress,
  isPollVoteExecutedAction,
  postHasPollAction
} from "@/helpers/pollActionDetect";
import {
  getPollEndTimestampSeconds,
  normalizePollOptions,
  validatePollOptions
} from "@/helpers/pollConstraints";

describe("pollActionDetect", () => {
  it("matches Orb poll module addresses case-insensitively", () => {
    expect(isPollActionModuleAddress(CONTRACTS.pollVoteAction)).toBe(true);
    expect(
      isPollActionModuleAddress(CONTRACTS.pollVoteAction.toLowerCase())
    ).toBe(true);
    expect(isPollActionModuleAddress(CONTRACTS.socialPaymentAction)).toBe(
      false
    );
    expect(isPollActionModuleAddress(null)).toBe(false);
  });

  it("detects UnknownPostAction polls on a post", () => {
    expect(
      postHasPollAction({
        actions: [
          {
            __typename: "UnknownPostAction",
            address: CONTRACTS.pollVoteAction.toLowerCase()
          }
        ]
      })
    ).toBe(true);
    expect(
      postHasPollAction({
        actions: [
          {
            __typename: "SimpleCollectAction",
            address: CONTRACTS.pollVoteAction
          }
        ]
      })
    ).toBe(false);
    expect(postHasPollAction({ actions: [] })).toBe(false);
  });

  it("detects executed poll votes on notifications", () => {
    expect(
      isPollVoteExecutedAction({
        __typename: "UnknownPostActionExecuted",
        action: { address: CONTRACTS.pollVoteAction }
      })
    ).toBe(true);
    expect(
      isPollVoteExecutedAction({
        __typename: "UnknownPostActionExecuted",
        action: { address: CONTRACTS.socialPaymentAction }
      })
    ).toBe(false);
    expect(
      isPollVoteExecutedAction({
        __typename: "TippingPostActionExecuted",
        action: { address: CONTRACTS.pollVoteAction }
      })
    ).toBe(false);
  });
});

describe("pollConstraints", () => {
  it("normalizes and validates option rules from the Orb contract", () => {
    expect(normalizePollOptions([" Yes ", "", "No"])).toEqual(["Yes", "No"]);
    expect(validatePollOptions(["Yes"])).toBe("pollOptionCount");
    expect(validatePollOptions(["Yes", "No"])).toBeNull();
    expect(validatePollOptions(["Yes", "Yes"])).toBe("pollDuplicateOptions");
    expect(validatePollOptions(["Yes", "a".repeat(26)])).toBe(
      "pollOptionLength"
    );
  });

  it("encodes end timestamps in unix seconds", () => {
    expect(getPollEndTimestampSeconds("1h", 1_000_000)).toBe(1_003_600);
    expect(getPollEndTimestampSeconds("7d", 1_000_000)).toBe(
      1_000_000 + 7 * 24 * 60 * 60
    );
  });
});

describe("pollAction encoding", () => {
  it("uses Orb lens.param keccak keys", () => {
    expect(POLL_PARAM_OPTIONS).toBe(
      keccak256(stringToBytes("lens.param.options"))
    );
    expect(POLL_PARAM_END_TIMESTAMP).toBe(
      keccak256(stringToBytes("lens.param.endTimestamp"))
    );
    expect(POLL_PARAM_ALLOW_MULTIPLE_ANSWERS).toBe(
      keccak256(stringToBytes("lens.param.allowMultipleAnswers"))
    );
    expect(POLL_PARAM_VOTE_OPTIONS).toBe(
      keccak256(stringToBytes("lens.param.voteOptions"))
    );
    expect(POLL_PARAM_OPTIONS).toBe(
      "0xb3b07c7b034d83c7460539ad9d5ba833df459b4462b7320af957655e85eadd2e"
    );
    expect(POLL_PARAM_VOTE_OPTIONS).toBe(
      "0x556afbd81021a38c884fb305b414139686e5b342bc8482734ca7d1d02ac92847"
    );
  });

  it("builds unknown action config and execute payloads", () => {
    const config = buildPollActionConfig({
      allowMultipleAnswers: true,
      endTimestamp: 1_723_651_200,
      options: ["yes", "no", "maybe"]
    });

    expect(config.unknown?.address).toBe(CONTRACTS.pollVoteAction);
    expect(config.unknown?.params).toHaveLength(3);
    expect(config.unknown?.params?.[0]).toHaveProperty("raw");

    const execute = buildExecutePollVoteRequest("123", [1, 2]);
    expect(execute.action.unknown?.address).toBe(CONTRACTS.pollVoteAction);
    expect(execute.action.unknown?.params?.[0]).toMatchObject({
      key: POLL_PARAM_VOTE_OPTIONS
    });
    expect(execute.action.unknown?.params?.[0]).not.toHaveProperty("raw");

    const configure = buildConfigurePollActionRequest("123", {
      allowMultipleAnswers: false,
      endTimestamp: 1_723_651_200,
      options: ["yes", "no"]
    });
    expect(configure.post).toBe("123");
    expect(configure.params.unknown?.address).toBe(CONTRACTS.pollVoteAction);
    expect(configure.params.unknown?.params).toHaveLength(3);
  });
});
