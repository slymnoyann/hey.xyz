const POLL_FEED_POST_INPUTS = [
  { name: "feed", type: "address" },
  { name: "postId", type: "uint256" }
] as const;

const POLL_FEED_POST_VOTER_INPUTS = [
  { name: "feed", type: "address" },
  { name: "postId", type: "uint256" },
  { name: "voter", type: "address" }
] as const;

/** Minimal ABI for Orb `OrbPollVoteAction` reads. */
export const POLL_ACTION_READ_ABI = [
  {
    inputs: POLL_FEED_POST_INPUTS,
    name: "getAllowMultipleAnswers",
    outputs: [{ type: "bool" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: POLL_FEED_POST_INPUTS,
    name: "getOptions",
    outputs: [{ type: "string[]" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: POLL_FEED_POST_INPUTS,
    name: "getPollEndTimestamp",
    outputs: [{ type: "uint72" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: POLL_FEED_POST_INPUTS,
    name: "getVoteCounts",
    outputs: [{ type: "uint256[]" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: POLL_FEED_POST_VOTER_INPUTS,
    name: "getVotedOption",
    outputs: [{ type: "uint8" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: POLL_FEED_POST_VOTER_INPUTS,
    name: "getVotedOptions",
    outputs: [{ type: "bool[]" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: POLL_FEED_POST_VOTER_INPUTS,
    name: "hasVoted",
    outputs: [{ type: "bool" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      { name: "feed", type: "address" },
      { name: "postId", type: "uint256" },
      { name: "voter", type: "address" },
      { name: "optionIndex", type: "uint8" }
    ],
    name: "hasVotedForOption",
    outputs: [{ type: "bool" }],
    stateMutability: "view",
    type: "function"
  }
] as const;
