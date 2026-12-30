import { useCallback } from "react";
import { toast } from "sonner";
import { type Address, createPublicClient } from "viem";
import { useConfig } from "wagmi";
import { CHAIN } from "@/data/chain";
import { ERRORS, WALLET_ERRORS } from "@/data/errors";
import {
  resolveCreatePostAuthorFromLensTransactionDetail,
  withResolvedCreatePostFeed
} from "@/helpers/decodeCreatePostAuthorFromLensTx";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import { parseNativeTokenAmountFromWei } from "@/helpers/formatNativeTokenAmountLabel";
import getRpc from "@/helpers/getRpc";
import { resolveOwnerWalletClientForSelfFunded } from "@/helpers/resolveOwnerWalletClientForSelfFunded";
import { sendTransactionWithOrbSponsorship } from "@/helpers/sendOrbSponsoredTransaction";
import { assertSignlessSessionHealthy } from "@/helpers/signless/ensureSignlessSessionHealth";
import { createSignlessWalletClient } from "@/helpers/signless/signlessTransactionSender";
import type { SocialPaymentActionType } from "@/helpers/socialPaymentActionTypes";
import { encodeLensAccountPayForInteractionBatch } from "@/helpers/socialPaymentLensAccountTx";
import {
  buildPostRulesProcessingParams,
  encodePayForInteraction,
  getSocialPaymentPostRuleFeeWei,
  getSocialPaymentRuleContext,
  payForInteractionLastAddress,
  type SocialPaymentPostRuleContext
} from "@/helpers/socialPaymentPostRule";
import {
  assertSocialPaymentPostRuleConfigured,
  readSocialPaymentPostRuleHasPrepaid
} from "@/helpers/socialPaymentPostRuleOnChain";
import { waitForOnChainTransactionReceipt } from "@/helpers/waitForOnChainTransactionReceipt";
import useHandleWrongNetwork from "@/hooks/useHandleWrongNetwork";
import { useLocale } from "@/hooks/useLocale";
import useOpenLensAccountTopUp, {
  computeLensAccountTopUpAmount
} from "@/hooks/useOpenLensAccountTopUp";
import type { TranslationKey } from "@/i18n/createTranslator";
import type {
  Eip712TransactionRequest,
  Eip1559TransactionRequest,
  PostFragment,
  PostRulesProcessingParams
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const PREPAY_LOG = "[Hey PostRulePrepay]";

type LensTransactionRaw = Eip1559TransactionRequest | Eip712TransactionRequest;

type PostRulePlan = Extract<
  SocialPaymentPostRulePrepayOutcome,
  { kind: "postRule" }
>;

interface PostRulePrepayExecutionOptions {
  prepayPayer?: Address | null;
  silent?: boolean;
  toastId?: string | number;
  transactionRaw?: LensTransactionRaw | null;
}

const lensPublicClient = createPublicClient({
  chain: CHAIN,
  transport: getRpc()
});

export type SocialPaymentPostRulePrepayOutcome =
  | { kind: "legacy" }
  | {
      alreadyPrepaid: boolean;
      context: SocialPaymentPostRuleContext;
      /**
       * Payer whose `hasPrepaid` answer `alreadyPrepaid` holds, set only when
       * the on-chain read succeeded. Lets the post-mutation check skip a second
       * identical read for the same payer.
       */
      hydratedPayer?: Address;
      kind: "postRule";
      processingParams: PostRulesProcessingParams[];
    }
  | { kind: "aborted" };

type PostRulePrepayPlan = Extract<
  SocialPaymentPostRulePrepayOutcome,
  { kind: "postRule" }
>;

export const resolveVerifiedPostRulePlan = async (
  basePlan: PostRulePrepayPlan,
  prepayPayer: Address | null | undefined,
  lensAccountAddress: Address | undefined,
  hydrateAlreadyPrepaid: (
    plan: PostRulePrepayPlan,
    prepayPayer?: Address | null
  ) => Promise<SocialPaymentPostRulePrepayOutcome>
): Promise<PostRulePrepayPlan | { kind: "aborted" }> => {
  if (!lensAccountAddress) {
    return { kind: "aborted" };
  }

  const payer = (prepayPayer ?? lensAccountAddress) as Address;

  // Nothing between the pre-mutation read and this point can change the
  // prepaid flag for the same payer (no transaction was sent yet), so the
  // earlier answer stands and saves one RPC round trip.
  if (basePlan.hydratedPayer?.toLowerCase() === payer.toLowerCase()) {
    return basePlan;
  }

  const hydrated = await hydrateAlreadyPrepaid(basePlan, payer);

  if (hydrated.kind !== "postRule") {
    return { kind: "aborted" };
  }

  return hydrated;
};

export const resolvePostRulePrepayPlan = (
  targetPost: PostFragment,
  actionType: SocialPaymentActionType,
  payerAddress?: string | null
): SocialPaymentPostRulePrepayOutcome => {
  const context = getSocialPaymentRuleContext(
    targetPost,
    actionType,
    payerAddress
  );
  if (!context) {
    return { kind: "legacy" };
  }

  return {
    alreadyPrepaid: false,
    context,
    kind: "postRule",
    processingParams: buildPostRulesProcessingParams(context.ruleId)
  };
};

interface UseSocialPaymentPostRulePrepayOptions {
  onError: (error: unknown) => void;
}

const useSocialPaymentPostRulePrepay = ({
  onError
}: UseSocialPaymentPostRulePrepayOptions) => {
  const { t } = useLocale();
  const config = useConfig();
  const handleWrongNetwork = useHandleWrongNetwork();
  const { currentAccount } = useAccountStore();
  const openLensAccountTopUp = useOpenLensAccountTopUp();

  const ensurePayerCanPay = useCallback(
    async (context: SocialPaymentPostRuleContext, payer: Address) => {
      const lensAccountAddress = currentAccount?.address as Address | undefined;

      if (!lensAccountAddress) {
        onError({
          message: ERRORS.SignWallet,
          name: "SocialPaymentPostRulePrepay"
        } as ApolloClientError);
        throw new Error(ERRORS.SignWallet);
      }

      const feeWei = getSocialPaymentPostRuleFeeWei(context);
      // Balance and simulation are independent reads; run them together. The
      // simulation fails anyway when funds are short, so its rejection is held
      // until the balance has been judged and the top-up path stays first.
      const simulation = assertSocialPaymentPostRuleConfigured(context, payer);
      simulation.catch(() => undefined);
      const payerBalance = await lensPublicClient.getBalance({
        address: payer
      });

      if (payerBalance < feeWei) {
        const requiredAmount = parseNativeTokenAmountFromWei(feeWei);
        const nativeBalance = parseNativeTokenAmountFromWei(payerBalance);

        if (payer.toLowerCase() === lensAccountAddress.toLowerCase()) {
          openLensAccountTopUp({
            amountToTopUp: computeLensAccountTopUpAmount(
              nativeBalance,
              requiredAmount
            ),
            requiredLensBalance: requiredAmount,
            showToast: false
          });
        }

        onError({
          message: WALLET_ERRORS.INSUFFICIENT_LENS_ACCOUNT_BALANCE,
          name: "SocialPaymentPostRulePrepay"
        } as ApolloClientError);
        throw new Error(WALLET_ERRORS.INSUFFICIENT_LENS_ACCOUNT_BALANCE);
      }

      await simulation;

      return { feeWei, payer };
    },
    [currentAccount?.address, onError, openLensAccountTopUp]
  );

  const resolvePrepayPayer = useCallback(
    (
      options: PostRulePrepayExecutionOptions | undefined,
      lensAccountAddress: Address
    ): Address => {
      const resolution = resolveCreatePostAuthorFromLensTransactionDetail(
        options?.transactionRaw ?? null,
        lensAccountAddress
      );

      return (options?.prepayPayer ??
        resolution.author ??
        lensAccountAddress) as Address;
    },
    []
  );

  const payForInteraction = useCallback(
    async (
      context: SocialPaymentPostRuleContext,
      options?: PostRulePrepayExecutionOptions
    ) => {
      const lensAccountAddress = currentAccount?.address as Address | undefined;
      if (!lensAccountAddress) {
        onError({
          message: ERRORS.SignWallet,
          name: "SocialPaymentPostRulePrepay"
        } as ApolloClientError);
        throw new Error(ERRORS.SignWallet);
      }

      const prepayPayer = resolvePrepayPayer(options, lensAccountAddress);
      const prepaidContext = withResolvedCreatePostFeed(
        context,
        options?.transactionRaw
      );
      // The session check (an `accountManagers` query) and the wallet client
      // import do not depend on the fee checks; start them alongside. Fee
      // errors are still reported first, as before.
      const walletClientPromise = assertSignlessSessionHealthy(
        lensAccountAddress
      ).then((session) => createSignlessWalletClient(session.privateKey));
      walletClientPromise.catch(() => undefined);
      const { feeWei } = await ensurePayerCanPay(prepaidContext, prepayPayer);
      const walletClient = await walletClientPromise;

      if (!walletClient.account) {
        onError({
          message: ERRORS.SignWallet,
          name: "SocialPaymentPostRulePrepay"
        } as ApolloClientError);
        throw new Error(ERRORS.SignWallet);
      }

      const usesLensAccountBatch =
        prepayPayer.toLowerCase() === lensAccountAddress.toLowerCase();

      const resolveSelfFundedWalletClient = async () => {
        await handleWrongNetwork();
        return resolveOwnerWalletClientForSelfFunded(config);
      };

      const hash = usesLensAccountBatch
        ? await sendTransactionWithOrbSponsorship(
            walletClient,
            {
              data: encodeLensAccountPayForInteractionBatch({
                context: prepaidContext,
                feeWei
              }),
              to: lensAccountAddress,
              value: 0n
            },
            { resolveSelfFundedWalletClient }
          )
        : await sendTransactionWithOrbSponsorship(
            walletClient,
            {
              data: encodePayForInteraction({
                actionType: prepaidContext.actionType,
                configSalt: prepaidContext.configSalt,
                feed: prepaidContext.feedAddress,
                group: prepaidContext.group,
                lastAddress: payForInteractionLastAddress(prepaidContext),
                rootPostId: prepaidContext.rootPostId
              }),
              to: prepaidContext.ruleAddress,
              value: feeWei
            },
            { resolveSelfFundedWalletClient }
          );

      await waitForOnChainTransactionReceipt(hash);
      return hash;
    },
    [config, ensurePayerCanPay, handleWrongNetwork, onError, resolvePrepayPayer]
  );

  const hydrateAlreadyPrepaid = useCallback(
    async (
      plan: Extract<SocialPaymentPostRulePrepayOutcome, { kind: "postRule" }>,
      prepayPayer?: Address | null
    ): Promise<SocialPaymentPostRulePrepayOutcome> => {
      const lensAccountAddress = currentAccount?.address as Address | undefined;
      if (!lensAccountAddress) {
        onError({
          message: ERRORS.SignWallet,
          name: "SocialPaymentPostRulePrepay"
        } as ApolloClientError);
        return { kind: "aborted" };
      }

      const payer = (prepayPayer ?? lensAccountAddress) as Address;

      try {
        const alreadyPrepaid = await readSocialPaymentPostRuleHasPrepaid(
          plan.context,
          payer
        );
        return { ...plan, alreadyPrepaid, hydratedPayer: payer };
      } catch (error) {
        console.error(`${PREPAY_LOG} hasPrepaid read failed`, {
          payer,
          ...formatUnknownErrorForLog(error)
        });
        return { ...plan, alreadyPrepaid: false, hydratedPayer: undefined };
      }
    },
    [currentAccount?.address, onError]
  );

  const executeSeparatePostRulePrepay = useCallback(
    async (
      context: SocialPaymentPostRuleContext,
      options?: PostRulePrepayExecutionOptions
    ) => {
      const isSilent = options?.silent === true;
      const ownsToast = !isSilent && options?.toastId === undefined;
      const toastId = isSilent
        ? undefined
        : (options?.toastId ??
          toast.loading(t("post.postRulePrepay.submitting")));

      try {
        const hash = await payForInteraction(context, options);
        if (ownsToast && toastId !== undefined) {
          toast.dismiss(toastId);
        }
        return hash;
      } catch (error) {
        if (!isSilent && toastId !== undefined) {
          toast.dismiss(toastId);
        }
        if (!isSilent) {
          handlePrepayFailure(onError, error, t);
        }
        throw error;
      }
    },
    [onError, payForInteraction, t]
  );

  /** Hydrates on-chain prepay state only; prepay runs merged into Lens tx or after mutation. */
  const preparePostRulePlanBeforeMutation = useCallback(
    async (
      basePlan: PostRulePlan
    ): Promise<SocialPaymentPostRulePrepayOutcome> => {
      const lensAccountAddress = currentAccount?.address as Address | undefined;
      if (!lensAccountAddress) {
        onError({
          message: ERRORS.SignWallet,
          name: "SocialPaymentPostRulePrepay"
        } as ApolloClientError);
        return { kind: "aborted" };
      }

      return hydrateAlreadyPrepaid(basePlan, lensAccountAddress);
    },
    [currentAccount?.address, hydrateAlreadyPrepaid, onError]
  );

  const runPrepayIfNeeded = useCallback(
    async (options: {
      targetPost: PostFragment;
      actionType: SocialPaymentActionType;
      separateTxOnly?: boolean;
    }): Promise<SocialPaymentPostRulePrepayOutcome> => {
      const basePlan = resolvePostRulePrepayPlan(
        options.targetPost,
        options.actionType,
        currentAccount?.address
      );

      if (basePlan.kind !== "postRule") {
        return basePlan;
      }

      const plan = await hydrateAlreadyPrepaid(basePlan);
      if (plan.kind !== "postRule") {
        return plan;
      }

      if (plan.alreadyPrepaid || !options.separateTxOnly) {
        return plan;
      }

      const toastId = toast.loading(t("post.postRulePrepay.loading"));

      try {
        await payForInteraction(plan.context);
        toast.dismiss(toastId);
        return { ...plan, alreadyPrepaid: true };
      } catch (error) {
        toast.dismiss(toastId);
        handlePrepayFailure(onError, error, t);
        return { kind: "aborted" };
      }
    },
    [
      currentAccount?.address,
      hydrateAlreadyPrepaid,
      onError,
      payForInteraction,
      t
    ]
  );

  return {
    executeSeparatePostRulePrepay,
    hydrateAlreadyPrepaid,
    preparePostRulePlanBeforeMutation,
    resolvePostRulePrepayPlan,
    runPrepayIfNeeded
  };
};

const handlePrepayFailure = (
  onError: (error: unknown) => void,
  error: unknown,
  t: (key: TranslationKey) => string
) => {
  console.error(`${PREPAY_LOG} prepay failed`, {
    ...formatUnknownErrorForLog(error)
  });

  const message = error instanceof Error ? error.message : String(error ?? "");

  if (message.includes("PrepaidStillActive")) {
    toast.error(t("post.postRulePrepay.stillActive"));
    return;
  }

  // The caller's onError shows the toast; toasting here as well flashed the
  // raw message before the translated one replaced it.
  onError(
    error instanceof Error
      ? ({
          message: error.message,
          name: "SocialPaymentPostRulePrepay"
        } as ApolloClientError)
      : ({
          message: "Social payment prepay failed",
          name: "SocialPaymentPostRulePrepay"
        } as ApolloClientError)
  );
};

export default useSocialPaymentPostRulePrepay;
