import {
  type Address,
  encodeAbiParameters,
  type Hex,
  keccak256,
  stringToBytes
} from "viem";
import { CONTRACTS } from "@/data/contracts";
import type {
  ConfigureAccountActionRequest,
  ExecuteAccountActionRequest
} from "@/indexer/generated";

const PIN_POST_PARAM_POST_ID = keccak256(
  stringToBytes("lens.param.postId")
) as Hex;
const PIN_POST_PARAM_FEED = keccak256(stringToBytes("lens.param.feed")) as Hex;

export const buildConfigurePinPostActionRequest =
  (): ConfigureAccountActionRequest => ({
    action: {
      unknown: {
        address: CONTRACTS.pinPostAccountAction
      }
    }
  });

export const buildExecutePinPostActionRequest = (
  account: string,
  postId: string,
  feedAddress: Address
): ExecuteAccountActionRequest => ({
  account,
  action: {
    unknown: {
      address: CONTRACTS.pinPostAccountAction,
      params: [
        {
          data: encodeAbiParameters([{ type: "uint256" }], [BigInt(postId)]),
          key: PIN_POST_PARAM_POST_ID
        },
        {
          data: encodeAbiParameters([{ type: "address" }], [feedAddress]),
          key: PIN_POST_PARAM_FEED
        }
      ]
    }
  }
});
