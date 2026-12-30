import {
  type Address,
  decodeFunctionData,
  encodeFunctionData,
  type Hex
} from "viem";
import type { Eip1559TransactionRequest } from "@/indexer/generated";

const IPostAction_PARAMETER_LIST = [
  { name: "originalMsgSender", type: "address" },
  { name: "feed", type: "address" },
  { name: "postId", type: "uint256" },
  {
    components: [
      { name: "key", type: "bytes32" },
      { name: "value", type: "bytes" }
    ],
    name: "params",
    type: "tuple[]"
  }
] as const;

const MODULE_POST_ACTION_ABI = [
  {
    inputs: IPostAction_PARAMETER_LIST,
    name: "configure",
    outputs: [{ name: "returnData", type: "bytes" }],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: IPostAction_PARAMETER_LIST,
    name: "execute",
    outputs: [{ name: "returnData", type: "bytes" }],
    stateMutability: "payable",
    type: "function"
  }
] as const;

const ACTION_HUB_POST_ACTION_ABI = [
  {
    inputs: [
      { name: "action", type: "address" },
      { name: "feed", type: "address" },
      { name: "postId", type: "uint256" },
      {
        components: [
          { name: "key", type: "bytes32" },
          { name: "value", type: "bytes" }
        ],
        name: "params",
        type: "tuple[]"
      }
    ],
    name: "configurePostAction",
    outputs: [{ name: "returnData", type: "bytes" }],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [
      { name: "action", type: "address" },
      { name: "feed", type: "address" },
      { name: "postId", type: "uint256" },
      {
        components: [
          { name: "key", type: "bytes32" },
          { name: "value", type: "bytes" }
        ],
        name: "params",
        type: "tuple[]"
      }
    ],
    name: "executePostAction",
    outputs: [{ name: "returnData", type: "bytes" }],
    stateMutability: "payable",
    type: "function"
  }
] as const;

const compareAddr = (a: string, b: string) =>
  a.toLowerCase() === b.toLowerCase();

type KeyValueTuple = { key: Hex; value: Hex };

export const patchSelfFundedRawIfDirectModuleCall = (
  raw: Eip1559TransactionRequest,
  opts: { hubAddress: Address; moduleAddress: Address }
): Eip1559TransactionRequest => {
  if (!compareAddr(String(raw.to), opts.moduleAddress)) {
    return raw;
  }

  let decoded: ReturnType<
    typeof decodeFunctionData<typeof MODULE_POST_ACTION_ABI>
  >;
  try {
    decoded = decodeFunctionData({
      abi: MODULE_POST_ACTION_ABI,
      data: raw.data as Hex
    });
  } catch {
    return raw;
  }

  if (
    decoded.functionName !== "execute" &&
    decoded.functionName !== "configure"
  ) {
    return raw;
  }

  const [, feed, postId, params] = decoded.args as [
    Address,
    Address,
    bigint,
    KeyValueTuple[]
  ];

  const hubFunctionName =
    decoded.functionName === "configure"
      ? "configurePostAction"
      : "executePostAction";

  const data = encodeFunctionData({
    abi: ACTION_HUB_POST_ACTION_ABI,
    args: [opts.moduleAddress, feed, postId, params],
    functionName: hubFunctionName
  });

  return {
    ...raw,
    data,
    to: opts.hubAddress
  };
};
