export const CREATE_POST_MUTATION = `mutation CreatePost($request: CreatePostRequest!) {
  post(request: $request) {
    __typename
    ... on PostResponse { hash }
    ... on SelfFundedTransactionRequest {
      raw { to data value gasLimit maxFeePerGas maxPriorityFeePerGas nonce }
    }
    ... on TransactionWillFail { reason }
  }
}`;

export const CREATE_POST_REQUEST_EXAMPLE = `{
  "contentUri": "lens://…",
  "feed": "0x…",
  "rules": {
    "required": [
      {
        "unknownRule": {
          "address": "0xAF9F4b0586183Ad2EEeF22086835c83A455A2719",
          "executeOn": ["CREATING_POST"],
          "params": [
            { "raw": { "key": "lens.param.prepaidTtlSeconds", "data": "0x…600" } },
            { "raw": { "key": "lens.param.postsRestricted", "data": "0x…true" } },
            { "raw": { "key": "repliesRestricted", "data": "0x…true" } },
            { "raw": { "key": "repostsRestricted", "data": "0x…true" } },
            { "raw": { "key": "quotesRestricted", "data": "0x…true" } }
          ]
        }
      }
    ]
  }
}`;

export const PAY_FOR_INTERACTION_EXAMPLE = `postRule.payForInteraction{value: 0.09e18}(
  feed,
  configSalt,   // bytes32(0) for a new root post
  entityId,     // 0 for prepaid original post
  actionType,   // 0 post · 1 comment · 2 repost · 3 quote
  account       // Lens account paying the fee
)

// Group feeds pass the extra group argument:
postRule.payForInteraction{value: 0.09e18}(
  feed, configSalt, entityId, actionType, account, group
)`;

export const HEADLESS_PIPELINE = `1. Challenge + authenticate against app 0x1eFA…BAA
2. Ensure the Lens account holds ≥ 0.09 GHO
3. payForInteraction (POST) on the current post rule
4. Upload Lens text-only metadata to Grove
5. CreatePost with the Social Payment rule attached
6. Poll post(txHash) until the indexer returns id + slug
7. Share https://hey.xyz/posts/{slug}`;
