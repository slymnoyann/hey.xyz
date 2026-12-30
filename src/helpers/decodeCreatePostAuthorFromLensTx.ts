import {
  type Address,
  decodeFunctionData,
  type Hex,
  isAddress,
  zeroAddress
} from "viem";
import { CREATE_POST_ABI } from "@/helpers/createPostAbi";
import { decodeLensAccountInnerTransactions } from "@/helpers/socialPaymentPostRuleAtomicTx";

type LensTransactionRaw = {
  data?: string | null;
  from?: string | null;
  to?: string | null;
};

type CreatePostAuthorResolveSource =
  | "directCalldata"
  | "innerBatchCalldata"
  | "lensAccountFallback"
  | "missingRaw"
  | "rawFrom";

interface CreatePostAuthorResolution {
  author: Address | null;
  source: CreatePostAuthorResolveSource;
}

const readAuthorFromCreatePostCalldata = (data: Hex): Address | null => {
  try {
    const decoded = decodeFunctionData({
      abi: CREATE_POST_ABI,
      data
    });
    const author = decoded.args[0]?.author;
    if (typeof author === "string" && isAddress(author)) {
      return author as Address;
    }
  } catch {
    return null;
  }

  return null;
};

/**
 * True when the calldata is a direct feed `post(...)` call rather than a Lens
 * account `executeTransaction(s)` wrapper. The API returns both shapes: reposts
 * and original posts on a feed can arrive unwrapped.
 */
export const isDirectCreatePostCalldata = (data: Hex): boolean =>
  readAuthorFromCreatePostCalldata(data) !== null;

export const resolveCreatePostAuthorFromLensTransactionDetail = (
  raw: LensTransactionRaw | null | undefined,
  lensAccountAddress?: Address | null
): CreatePostAuthorResolution => {
  if (!raw) {
    return {
      author: lensAccountAddress ?? null,
      source: "missingRaw"
    };
  }

  if (typeof raw.data === "string" && raw.data.startsWith("0x")) {
    const directAuthor = readAuthorFromCreatePostCalldata(raw.data as Hex);
    if (directAuthor) {
      return { author: directAuthor, source: "directCalldata" };
    }

    const innerTransactions = decodeLensAccountInnerTransactions(
      raw.data as Hex
    );
    if (innerTransactions) {
      for (const inner of innerTransactions) {
        const author = readAuthorFromCreatePostCalldata(inner.data);
        if (author) {
          return { author, source: "innerBatchCalldata" };
        }
      }
    }
  }

  if (typeof raw.from === "string" && isAddress(raw.from)) {
    return { author: raw.from as Address, source: "rawFrom" };
  }

  return {
    author: lensAccountAddress ?? null,
    source: "lensAccountFallback"
  };
};

const isUsableFeedAddress = (
  value: string | null | undefined
): value is Address =>
  typeof value === "string" &&
  isAddress(value) &&
  value.toLowerCase() !== zeroAddress.toLowerCase();

/** Lens account inner `createPost` target, or a direct `createPost` `to`. */
export const resolveCreatePostFeedFromLensTransaction = (
  raw: LensTransactionRaw | null | undefined
): Address | null => {
  if (!raw) {
    return null;
  }

  if (typeof raw.data === "string" && raw.data.startsWith("0x")) {
    const data = raw.data as Hex;
    if (readAuthorFromCreatePostCalldata(data) && isUsableFeedAddress(raw.to)) {
      return raw.to;
    }

    const innerTransactions = decodeLensAccountInnerTransactions(data);
    if (innerTransactions) {
      for (const inner of innerTransactions) {
        if (
          readAuthorFromCreatePostCalldata(inner.data) &&
          isUsableFeedAddress(inner.target)
        ) {
          return inner.target;
        }
      }
    }
  }

  return null;
};

export const withResolvedCreatePostFeed = <T extends { feedAddress: Address }>(
  context: T,
  raw: LensTransactionRaw | null | undefined
): T => {
  if (isUsableFeedAddress(context.feedAddress)) {
    return context;
  }

  const feed = resolveCreatePostFeedFromLensTransaction(raw);
  if (!feed) {
    return context;
  }

  return { ...context, feedAddress: feed };
};
