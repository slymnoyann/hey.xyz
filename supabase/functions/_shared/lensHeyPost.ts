import {
  type Address,
  createPublicClient,
  createWalletClient,
  encodeFunctionData,
  type Hex,
  http,
  zeroAddress
} from "npm:viem@2.21.54";
import { privateKeyToAccount } from "npm:viem@2.21.54/accounts";
import { sendTransaction } from "npm:viem@2.21.54/zksync";
import {
  ACTION_TYPE_POST,
  GROVE_STORAGE_URL,
  HEY_APP_ID,
  HEY_ORIGIN,
  LENS_ACCOUNT_EXECUTE_TRANSACTIONS_ABI,
  LENS_CHAIN_ID,
  LENS_GLOBAL_FEED,
  LENS_GRAPHQL_URL,
  lensChain,
  POST_FEE_WEI,
  SOCIAL_PAYMENT_POST_RULE
} from "./heyLensConstants.ts";
import { buildSocialPaymentPostRuleAttachConfig } from "./socialPaymentPostRule.ts";

export interface LensHeyPostResult {
  createTxHash: string;
  feeTxHash: string;
  heySlug: string;
  lensPostId: string;
}

export interface LensHeyPostImage {
  altTag: string;
  bytes: Uint8Array;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
}

interface LensHeyPostConfig {
  content: string;
  /** Optional Lens feed (e.g. group feed). Omits → Lens global feed. */
  feedAddress?: Address;
  /** Group contract for V2 `lens.param.group` when posting to a group feed. */
  groupAddress?: Address;
  /** Optional primary image uploaded to Grove and attached via `posts/image/3.0.0`. */
  image?: LensHeyPostImage;
  lensAccount: Address;
  lensRpcUrl: string;
  signerPrivateKey: Hex;
  title: string;
}

interface SelfFundedRaw {
  data: Hex;
  from: Address;
  gasLimit: string;
  maxFeePerGas: string;
  maxPriorityFeePerGas: string;
  nonce: number;
  to: Address;
  value: string;
}

const gql = async <T>(
  query: string,
  variables: Record<string, unknown>,
  accessToken?: string
): Promise<T> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Origin: HEY_ORIGIN
  };

  if (accessToken) {
    headers["X-Access-Token"] = accessToken;
  }

  const response = await fetch(LENS_GRAPHQL_URL, {
    body: JSON.stringify({ query, variables }),
    headers,
    method: "POST"
  });

  const payload = (await response.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join("; "));
  }

  if (!payload.data) {
    throw new Error("Lens GraphQL returned no data");
  }

  return payload.data;
};

const authenticate = async (
  lensAccount: Address,
  signerPrivateKey: Hex,
  walletClient: ReturnType<typeof createWalletClient>
): Promise<string> => {
  const signer = privateKeyToAccount(signerPrivateKey);
  const isDirectOwner =
    signer.address.toLowerCase() === lensAccount.toLowerCase();

  const challengeRequest = isDirectOwner
    ? {
        accountOwner: {
          account: lensAccount,
          app: HEY_APP_ID,
          owner: signer.address
        }
      }
    : {
        accountManager: {
          account: lensAccount,
          app: HEY_APP_ID,
          manager: signer.address
        }
      };

  const challengeData = await gql<{ challenge: { id: string; text: string } }>(
    "mutation Challenge($request: ChallengeRequest!) { challenge(request: $request) { id text } }",
    { request: challengeRequest }
  );

  if (!challengeData.challenge?.text) {
    throw new Error("Lens challenge failed");
  }

  const signature = await walletClient.signMessage({
    account: signer,
    message: challengeData.challenge.text
  });

  const authData = await gql<{
    authenticate: { accessToken?: string; reason?: string };
  }>(
    "mutation Authenticate($request: SignedAuthChallenge!) { authenticate(request: $request) { ... on AuthenticationTokens { accessToken refreshToken } ... on ForbiddenError { reason } } }",
    {
      request: {
        id: challengeData.challenge.id,
        signature
      }
    }
  );

  const accessToken = authData.authenticate?.accessToken;

  if (!accessToken) {
    throw new Error(
      `Lens authenticate failed: ${authData.authenticate?.reason ?? "unknown"}`
    );
  }

  return accessToken;
};

const buildTextOnlyMetadata = (content: string, title: string) => ({
  $schema: "https://json-schemas.lens.dev/posts/text-only/3.0.0.json",
  description: content,
  lens: {
    content,
    id: crypto.randomUUID(),
    locale: "en",
    mainContentFocus: "TEXT_ONLY"
  },
  name: title
});

const buildImageMetadata = (
  content: string,
  title: string,
  imageUri: string,
  mimeType: LensHeyPostImage["mimeType"],
  altTag: string
) => ({
  $schema: "https://json-schemas.lens.dev/posts/image/3.0.0.json",
  description: content,
  lens: {
    content,
    id: crypto.randomUUID(),
    image: {
      altTag,
      item: imageUri,
      type: mimeType
    },
    locale: "en",
    mainContentFocus: "IMAGE"
  },
  name: title
});

const uploadBytesToGrove = async (
  bytes: Uint8Array,
  contentType: string
): Promise<string> => {
  const response = await fetch(
    `${GROVE_STORAGE_URL}?chain_id=${LENS_CHAIN_ID}`,
    {
      body: new Uint8Array(bytes),
      headers: {
        "Content-Length": bytes.byteLength.toString(),
        "Content-Type": contentType
      },
      method: "POST"
    }
  );

  if (!response.ok) {
    let message = `Grove upload failed: HTTP ${response.status}`;

    try {
      const errorPayload = (await response.json()) as { message?: string };
      if (errorPayload.message) {
        message = errorPayload.message;
      }
    } catch {
      const text = await response.text();

      if (text) {
        message = text;
      }
    }

    throw new Error(message);
  }

  const resources = (await response.json()) as Array<{ uri?: string }>;
  const uri = resources[0]?.uri;

  if (!uri) {
    throw new Error("Grove upload returned no URI");
  }

  return uri;
};

const uploadMetadata = async (
  content: string,
  title: string,
  uploadedImage?: {
    altTag: string;
    mimeType: LensHeyPostImage["mimeType"];
    uri: string;
  }
): Promise<string> => {
  const metadata = uploadedImage
    ? buildImageMetadata(
        content,
        title,
        uploadedImage.uri,
        uploadedImage.mimeType,
        uploadedImage.altTag
      )
    : buildTextOnlyMetadata(content, title);
  const body = JSON.stringify(metadata);
  const bytes = new TextEncoder().encode(body);

  return uploadBytesToGrove(bytes, "application/json");
};

const createPost = async (
  accessToken: string,
  contentUri: string,
  feedAddress?: Address,
  groupAddress?: Address
): Promise<
  | { kind: "direct"; hash: string }
  | { kind: "self-funded"; raw: SelfFundedRaw }
  | { kind: "will-fail"; reason: string }
> => {
  const data = await gql<{
    post: {
      __typename: string;
      hash?: string;
      reason?: string;
      raw?: SelfFundedRaw;
    };
  }>(
    `mutation CreatePost($request: CreatePostRequest!) {
      post(request: $request) {
        __typename
        ... on PostResponse { hash }
        ... on SelfFundedTransactionRequest {
          raw {
            chainId data from gasLimit maxFeePerGas maxPriorityFeePerGas nonce to type value
          }
        }
        ... on TransactionWillFail { reason }
      }
    }`,
    {
      request: {
        contentUri,
        ...(feedAddress ? { feed: feedAddress } : {}),
        rules: {
          required: [
            {
              unknownRule: buildSocialPaymentPostRuleAttachConfig(
                groupAddress ? { group: groupAddress } : undefined
              )
            }
          ]
        }
      }
    },
    accessToken
  );

  const post = data.post;

  if (post.__typename === "PostResponse" && post.hash) {
    return { hash: post.hash, kind: "direct" };
  }

  if (post.__typename === "SelfFundedTransactionRequest" && post.raw) {
    return { kind: "self-funded", raw: post.raw };
  }

  if (post.__typename === "TransactionWillFail") {
    return { kind: "will-fail", reason: post.reason ?? "unknown" };
  }

  throw new Error(`Unexpected CreatePost response: ${post.__typename}`);
};

const getFreshNonce = async (
  publicClient: ReturnType<typeof createPublicClient>,
  address: Address
): Promise<number> => {
  const nonce = await publicClient.getTransactionCount({
    address,
    blockTag: "pending"
  });

  return Number(nonce);
};

const sendSelfFundedTx = async (
  walletClient: ReturnType<typeof createWalletClient>,
  publicClient: ReturnType<typeof createPublicClient>,
  raw: SelfFundedRaw,
  signerAddress: Address
): Promise<Hex> => {
  if (raw.from.toLowerCase() !== signerAddress.toLowerCase()) {
    throw new Error(
      `Signer mismatch: raw.from=${raw.from} signer=${signerAddress}`
    );
  }

  const signer = walletClient.account;

  if (!signer) {
    throw new Error("Wallet account missing");
  }

  const nonce = await getFreshNonce(publicClient, signerAddress);

  return sendTransaction(walletClient, {
    account: signer,
    chain: lensChain,
    data: raw.data,
    gas: BigInt(raw.gasLimit),
    maxFeePerGas: BigInt(raw.maxFeePerGas),
    maxPriorityFeePerGas: BigInt(raw.maxPriorityFeePerGas),
    nonce,
    to: raw.to,
    value: BigInt(raw.value)
  });
};

const waitForIndexedPost = async (
  accessToken: string,
  txHash: string,
  timeoutMs = 90_000
): Promise<{ feedAddress?: string; id: string; slug: string }> => {
  let delay = 2000;
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const data = await gql<{
      post: {
        __typename?: string;
        feed?: { address?: string };
        id?: string;
        slug?: string;
      };
    }>(
      `query Post($request: PostRequest!) {
        post(request: $request) {
          __typename
          ... on Post { id slug feed { address } }
        }
      }`,
      { request: { txHash } },
      accessToken
    );

    const post = data.post;

    if (post?.id) {
      return {
        feedAddress: post.feed?.address,
        id: post.id,
        slug: post.slug ?? post.id
      };
    }

    await new Promise((resolve) => setTimeout(resolve, delay));
    delay = Math.min(delay * 2, 8000);
  }

  throw new Error("Post not indexed within timeout");
};

const ZERO_BYTES32 =
  "0x0000000000000000000000000000000000000000000000000000000000000000" as Hex;

const PAY_FOR_INTERACTION_ABI = [
  {
    inputs: [
      { name: "feed", type: "address" },
      { name: "configSalt", type: "bytes32" },
      { name: "entityId", type: "uint256" },
      { name: "actionType", type: "uint8" },
      { name: "account", type: "address" }
    ],
    name: "payForInteraction",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  }
] as const;

const PAY_FOR_INTERACTION_WITH_GROUP_ABI = [
  {
    inputs: [
      { name: "feed", type: "address" },
      { name: "configSalt", type: "bytes32" },
      { name: "entityId", type: "uint256" },
      { name: "actionType", type: "uint8" },
      { name: "account", type: "address" },
      { name: "group", type: "address" }
    ],
    name: "payForInteraction",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  }
] as const;

const encodeOriginalPostPrepaid = (
  feed: Address,
  account: Address,
  group?: Address
): Hex => {
  const payCalldata =
    group && group.toLowerCase() !== zeroAddress
      ? encodeFunctionData({
          abi: PAY_FOR_INTERACTION_WITH_GROUP_ABI,
          args: [feed, ZERO_BYTES32, 0n, ACTION_TYPE_POST, account, group],
          functionName: "payForInteraction"
        })
      : encodeFunctionData({
          abi: PAY_FOR_INTERACTION_ABI,
          args: [feed, ZERO_BYTES32, 0n, ACTION_TYPE_POST, account],
          functionName: "payForInteraction"
        });

  return encodeFunctionData({
    abi: LENS_ACCOUNT_EXECUTE_TRANSACTIONS_ABI,
    args: [
      [
        {
          data: payCalldata,
          target: SOCIAL_PAYMENT_POST_RULE,
          value: POST_FEE_WEI
        }
      ]
    ],
    functionName: "executeTransactions"
  });
};

const payOriginalPostFee = async (
  walletClient: ReturnType<typeof createWalletClient>,
  publicClient: ReturnType<typeof createPublicClient>,
  lensAccount: Address,
  feedAddress: Address,
  signerAddress: Address,
  groupAddress?: Address
): Promise<Hex> => {
  const balance = await publicClient.getBalance({ address: lensAccount });

  if (balance < POST_FEE_WEI) {
    throw new Error(
      `Insufficient GHO on Lens account. Need ${POST_FEE_WEI.toString()} wei, have ${balance.toString()} wei`
    );
  }

  const signer = walletClient.account;

  if (!signer) {
    throw new Error("Wallet account missing");
  }

  const nonce = await getFreshNonce(publicClient, signerAddress);
  const feeTxHash = await sendTransaction(walletClient, {
    account: signer,
    chain: lensChain,
    data: encodeOriginalPostPrepaid(feedAddress, lensAccount, groupAddress),
    nonce,
    to: lensAccount,
    value: 0n
  });

  await publicClient.waitForTransactionReceipt({ hash: feeTxHash });

  return feeTxHash;
};

export const publishHeyPost = async (
  config: LensHeyPostConfig
): Promise<LensHeyPostResult> => {
  const signer = privateKeyToAccount(config.signerPrivateKey);
  const transport = http(config.lensRpcUrl);

  const publicClient = createPublicClient({
    chain: lensChain,
    transport
  });

  const walletClient = createWalletClient({
    account: signer,
    chain: lensChain,
    transport
  });

  const accessToken = await authenticate(
    config.lensAccount,
    config.signerPrivateKey,
    walletClient
  );

  const feedAddress = config.feedAddress ?? LENS_GLOBAL_FEED;

  // Upload image + metadata before spending the post fee so a Grove hiccup
  // never leaves a paid fee without a post.
  const uploadedImage = config.image
    ? {
        altTag: config.image.altTag,
        mimeType: config.image.mimeType,
        uri: await uploadBytesToGrove(config.image.bytes, config.image.mimeType)
      }
    : undefined;
  const contentUri = await uploadMetadata(
    config.content,
    config.title,
    uploadedImage
  );

  const feeTxHash = await payOriginalPostFee(
    walletClient,
    publicClient,
    config.lensAccount,
    feedAddress,
    signer.address,
    config.groupAddress
  );

  const createResult = await createPost(
    accessToken,
    contentUri,
    feedAddress,
    config.groupAddress
  );

  let createTxHash: string;

  if (createResult.kind === "direct") {
    createTxHash = createResult.hash;
  } else if (createResult.kind === "self-funded") {
    const hash = await sendSelfFundedTx(
      walletClient,
      publicClient,
      createResult.raw,
      signer.address
    );
    await publicClient.waitForTransactionReceipt({ hash });
    createTxHash = hash;
  } else {
    throw new Error(`CreatePost will fail: ${createResult.reason}`);
  }

  const indexedPost = await waitForIndexedPost(accessToken, createTxHash);

  return {
    createTxHash,
    feeTxHash,
    heySlug: indexedPost.slug,
    lensPostId: indexedPost.id
  };
};
