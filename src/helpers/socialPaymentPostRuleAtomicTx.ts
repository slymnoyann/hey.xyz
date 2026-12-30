import { decodeFunctionData, type Hex, zeroAddress } from "viem";
import {
  LENS_ACCOUNT_EXECUTE_TRANSACTION_ABI,
  LENS_ACCOUNT_EXECUTE_TRANSACTIONS_ABI
} from "@/data/lensAccount";
import { isDirectCreatePostCalldata } from "@/helpers/decodeCreatePostAuthorFromLensTx";
import type { LensAccountTransaction } from "@/helpers/lensAccountTx";
import { encodeLensAccountExecuteTransactions } from "@/helpers/lensAccountTx";
import { canUsePrefilledCustomSignature } from "@/helpers/signless/signlessTransactionSender";
import {
  encodePayForInteraction,
  getSocialPaymentPostRuleFeeWei,
  isSocialPaymentPostRuleV2Address,
  payForInteractionLastAddress,
  type SocialPaymentPostRuleContext
} from "@/helpers/socialPaymentPostRule";
import type {
  Eip712TransactionRequest,
  Eip1559TransactionRequest,
  SelfFundedTransactionRequestFragment,
  SponsoredTransactionRequestFragment,
  TransactionWillFailFragment
} from "@/indexer/generated";

type LensTransactionRaw = Eip1559TransactionRequest | Eip712TransactionRequest;

type MergeableLensTransactionRequest =
  | SelfFundedTransactionRequestFragment
  | SponsoredTransactionRequestFragment;

type LensTransactionRequestCandidate =
  | MergeableLensTransactionRequest
  | TransactionWillFailFragment
  | { __typename?: string; hash?: unknown };

export const decodeLensAccountInnerTransactions = (
  data: Hex
): LensAccountTransaction[] | null => {
  try {
    const decoded = decodeFunctionData({
      abi: [
        ...LENS_ACCOUNT_EXECUTE_TRANSACTION_ABI,
        ...LENS_ACCOUNT_EXECUTE_TRANSACTIONS_ABI
      ],
      data
    });

    if (decoded.functionName === "executeTransactions") {
      return decoded.args[0] as LensAccountTransaction[];
    }

    if (decoded.functionName === "executeTransaction") {
      const [target, value, innerData] = decoded.args as [
        LensAccountTransaction["target"],
        LensAccountTransaction["value"],
        Hex
      ];
      return [{ data: innerData, target, value }];
    }
  } catch {
    return null;
  }

  return null;
};

export const canDecodeLensAccountTransactionForPostRuleMerge = (
  transactionData: unknown
): transactionData is MergeableLensTransactionRequest & {
  raw: LensTransactionRaw;
} => {
  if (!transactionData || typeof transactionData !== "object") {
    return false;
  }

  const request = transactionData as LensTransactionRequestCandidate;
  if (
    request.__typename !== "SponsoredTransactionRequest" &&
    request.__typename !== "SelfFundedTransactionRequest"
  ) {
    return false;
  }

  if (!("raw" in request) || typeof request.raw?.data !== "string") {
    return false;
  }

  return decodeLensAccountInnerTransactions(request.raw.data as Hex) !== null;
};

export const canMergePostRulePrepayIntoLensTransaction = (
  transactionData: unknown
): transactionData is MergeableLensTransactionRequest & {
  raw: LensTransactionRaw;
} => {
  if (!canDecodeLensAccountTransactionForPostRuleMerge(transactionData)) {
    return false;
  }

  const raw = transactionData.raw;
  if ("customData" in raw && canUsePrefilledCustomSignature(raw)) {
    return false;
  }

  return true;
};

/**
 * Same predicate for an unwrapped feed `post(...)` call. Reposts and original
 * posts on a feed can arrive without the Lens account wrapper, which made both
 * merge branches miss and forced a separate gas-paying transaction.
 */
export const canMergePostRulePaymentIntoDirectFeedTransaction = (
  transactionData: unknown
): transactionData is MergeableLensTransactionRequest & {
  raw: LensTransactionRaw;
} => {
  if (!transactionData || typeof transactionData !== "object") {
    return false;
  }

  const request = transactionData as LensTransactionRequestCandidate;
  if (
    request.__typename !== "SponsoredTransactionRequest" &&
    request.__typename !== "SelfFundedTransactionRequest"
  ) {
    return false;
  }

  if (!("raw" in request) || typeof request.raw?.data !== "string") {
    return false;
  }

  return isDirectCreatePostCalldata(request.raw.data as Hex);
};

const stripPrefilledCustomSignature = (
  raw: LensTransactionRaw
): LensTransactionRaw => {
  if (!("customData" in raw) || !raw.customData) {
    return raw;
  }

  return {
    ...raw,
    customData: {
      ...raw.customData,
      customSignature: "0x"
    }
  };
};

const applyMergedInnerTransactions = <
  T extends MergeableLensTransactionRequest
>(
  transactionData: T,
  mergedData: Hex,
  options?: { inflateGasLimit?: boolean; stripCustomSignature?: boolean }
): T => {
  const raw = options?.stripCustomSignature
    ? stripPrefilledCustomSignature(transactionData.raw as LensTransactionRaw)
    : transactionData.raw;
  const gasLimit = options?.inflateGasLimit
    ? Math.ceil(Number(raw.gasLimit) * 3)
    : raw.gasLimit;

  return {
    ...transactionData,
    raw: {
      ...raw,
      data: mergedData,
      gasLimit,
      value: "0"
    }
  } as T;
};

const mergePostRulePrepayIntoLensTransactionData = (
  data: Hex,
  context: SocialPaymentPostRuleContext
): Hex => {
  const innerTransactions = decodeLensAccountInnerTransactions(data);
  if (!innerTransactions) {
    throw new Error(
      "Lens account execute payload could not be decoded for atomic prepay"
    );
  }

  const feeWei = getSocialPaymentPostRuleFeeWei(context);
  const payCalldata = encodePayForInteraction({
    actionType: context.actionType,
    configSalt: context.configSalt,
    feed: context.feedAddress,
    group: context.group,
    lastAddress: payForInteractionLastAddress(context),
    rootPostId: context.rootPostId
  });

  return encodeLensAccountExecuteTransactions([
    {
      data: payCalldata,
      target: context.ruleAddress,
      value: feeWei
    },
    ...innerTransactions
  ]);
};

const mergePostRuleHelperValueIntoLensTransactionData = (
  data: Hex,
  context: SocialPaymentPostRuleContext
): Hex => {
  const innerTransactions = decodeLensAccountInnerTransactions(data);
  if (!innerTransactions) {
    throw new Error(
      "Lens account execute payload could not be decoded for native helper value"
    );
  }

  const feeWei = getSocialPaymentPostRuleFeeWei(context);
  const feed = context.feedAddress.toLowerCase();
  const hasFeed = feed !== zeroAddress.toLowerCase();
  let patched = false;

  const next = innerTransactions.map((transaction) => {
    if (patched) {
      return transaction;
    }

    const matchesFeed = hasFeed && transaction.target.toLowerCase() === feed;
    if (!matchesFeed && hasFeed) {
      return transaction;
    }

    // The API can already carry the helper value for feed posts. Topping it up
    // again would charge the fee twice, so only the shortfall is added.
    if (transaction.value >= feeWei) {
      patched = true;
      return transaction;
    }

    patched = true;
    return {
      ...transaction,
      value: transaction.value + feeWei
    };
  });

  if (!patched && next[0]) {
    next[0] = {
      ...next[0],
      value: next[0].value + feeWei
    };
  }

  return encodeLensAccountExecuteTransactions(next);
};

const mergePostRulePrepayIntoLensTransactionRequest = <
  T extends MergeableLensTransactionRequest
>(
  transactionData: T,
  context: SocialPaymentPostRuleContext
): T => {
  if (!canMergePostRulePrepayIntoLensTransaction(transactionData)) {
    throw new Error(
      "Transaction request cannot be merged with post rule prepay"
    );
  }

  return applyMergedInnerTransactions(
    transactionData,
    mergePostRulePrepayIntoLensTransactionData(
      transactionData.raw.data as Hex,
      context
    )
  );
};

const mergePostRuleHelperValueIntoLensTransactionRequest = <
  T extends MergeableLensTransactionRequest
>(
  transactionData: T,
  context: SocialPaymentPostRuleContext,
  options?: { stripCustomSignature?: boolean }
): T => {
  if (
    options?.stripCustomSignature
      ? !canDecodeLensAccountTransactionForPostRuleMerge(transactionData)
      : !canMergePostRulePrepayIntoLensTransaction(transactionData)
  ) {
    throw new Error(
      "Transaction request cannot be merged with post rule helper value"
    );
  }

  return applyMergedInnerTransactions(
    transactionData,
    mergePostRuleHelperValueIntoLensTransactionData(
      transactionData.raw.data as Hex,
      context
    ),
    options
  );
};

export const mergePostRulePaymentIntoLensTransactionRequest = <
  T extends MergeableLensTransactionRequest
>(
  transactionData: T,
  context: SocialPaymentPostRuleContext,
  options?: { stripCustomSignature?: boolean }
): T => {
  if (isSocialPaymentPostRuleV2Address(context.ruleAddress)) {
    return mergePostRuleHelperValueIntoLensTransactionRequest(
      transactionData,
      context,
      options
    );
  }

  return mergePostRulePrepayIntoLensTransactionRequest(
    transactionData,
    context
  );
};

/**
 * Adds the V2 helper value to an unwrapped feed `post(...)` transaction: the fee
 * rides on the outer call's `value`, and the stale signature is dropped so the
 * transaction can be re-signed with the API's paymaster still attached.
 */
export const mergePostRuleHelperValueIntoDirectFeedTransactionRequest = <
  T extends MergeableLensTransactionRequest
>(
  transactionData: T,
  context: SocialPaymentPostRuleContext,
  options?: { stripCustomSignature?: boolean }
): T => {
  const baseRaw = transactionData.raw as LensTransactionRaw;
  const raw =
    options?.stripCustomSignature === true
      ? stripPrefilledCustomSignature(baseRaw)
      : baseRaw;
  const feeWei = getSocialPaymentPostRuleFeeWei(context);
  const currentValue = BigInt(raw.value ?? "0");
  const nextValue =
    currentValue >= feeWei ? currentValue : currentValue + feeWei;

  return {
    ...transactionData,
    raw: { ...raw, value: nextValue.toString() }
  } as T;
};
