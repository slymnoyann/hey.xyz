import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import BackButton from "@/components/Shared/BackButton";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import Image from "@/components/Shared/UI/Image";
import Input from "@/components/Shared/UI/Input";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { NATIVE_TOKEN_SYMBOL, STATIC_IMAGES_URL } from "@/data/constants";
import { SETTINGS_CARD_HEADER_TITLE_CLASS } from "@/helpers/designSystem";
import errorToast from "@/helpers/errorToast";
import {
  hapticSelection,
  hapticSuccess,
  hapticWarning
} from "@/helpers/haptics";
import { getSimplePaymentDetails } from "@/helpers/rules";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import useWaitForTransactionToComplete from "@/hooks/useWaitForTransactionToComplete";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  type AccountFollowRules,
  AccountFollowRuleType,
  type AccountFragment,
  useMeLazyQuery,
  useUpdateAccountFollowRulesMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const DECIMAL_INPUT_PATTERN = /^\d*([.,]\d*)?$/;

const parseAmountInput = (raw: string): number => {
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) {
    return Number.NaN;
  }

  return Number(normalized);
};

const SuperFollow = () => {
  const { t } = useLocale();
  const { currentAccount, setCurrentAccount } = useAccountStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [amountInput, setAmountInput] = useState("");
  const lastActionRef = useRef<"remove" | "update">("update");
  const handleTransactionLifecycle = useTransactionLifecycle();
  const waitForTransactionToComplete = useWaitForTransactionToComplete();
  const [getCurrentAccountDetails] = useMeLazyQuery({
    fetchPolicy: "no-cache"
  });

  const account = currentAccount as AccountFragment;
  const simplePaymentRule = [
    ...account.rules.required,
    ...account.rules.anyOf
  ].find((rule) => rule.type === AccountFollowRuleType.SimplePayment);
  const { amount: simplePaymentAmount } = getSimplePaymentDetails(
    account.rules as AccountFollowRules
  );

  useEffect(() => {
    setAmountInput(simplePaymentAmount ? String(simplePaymentAmount) : "");
  }, [simplePaymentAmount]);

  const refreshAccount = async () => {
    const accountData = await getCurrentAccountDetails();
    const updatedAccount = accountData?.data?.me.loggedInAs.account;
    if (updatedAccount) {
      setCurrentAccount(updatedAccount);
    }
  };

  const onCompleted = async (hash: string) => {
    try {
      await waitForTransactionToComplete(hash, { onIndexed: refreshAccount });
      hapticSuccess();
      toast.success(
        lastActionRef.current === "remove"
          ? t("settings.monetizePage.superFollowRemoved")
          : t("settings.monetizePage.superFollowUpdated")
      );
    } catch (error) {
      errorToast(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    hapticWarning();
    errorToast(error);
  }, []);

  const [updateAccountFollowRules] = useUpdateAccountFollowRulesMutation({
    onCompleted: async ({ updateAccountFollowRules }) => {
      if (
        updateAccountFollowRules.__typename ===
        "UpdateAccountFollowRulesResponse"
      ) {
        return onCompleted(updateAccountFollowRules.hash);
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: updateAccountFollowRules
      });
    },
    onError
  });

  const amount = parseAmountInput(amountInput);

  const handleUpdateRule = (remove: boolean) => {
    if (!remove && (!Number.isFinite(amount) || amount <= 0)) {
      return toast.error(t("settings.monetizePage.enterValidAmount"));
    }

    lastActionRef.current = remove ? "remove" : "update";
    setIsSubmitting(true);
    hapticSelection();
    umami.track(remove ? "remove_super_follow" : "update_super_follow");

    return updateAccountFollowRules({
      variables: {
        request: {
          ...(remove
            ? { toRemove: [simplePaymentRule?.id] }
            : {
                ...(simplePaymentRule && {
                  toRemove: [simplePaymentRule?.id]
                }),
                toAdd: {
                  required: [
                    {
                      simplePaymentRule: {
                        native: amount.toString(),
                        recipient: account.address
                      }
                    }
                  ]
                }
              })
        }
      }
    });
  };

  return (
    <Card>
      <CardHeader
        icon={<BackButton path="/settings" />}
        title={t("settings.monetizePage.superFollow")}
        titleAs="h1"
        titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
      />
      <div className="m-4 flex flex-col gap-y-4 sm:m-5">
        <p className="text-pretty text-sm text-text-secondary leading-relaxed">
          {formatTranslation(
            t("settings.monetizePage.superFollowDescription"),
            { symbol: NATIVE_TOKEN_SYMBOL }
          )}
        </p>
        <Input
          autoComplete="off"
          className="min-h-11 tabular-nums"
          iconRight={
            <span className="font-semibold text-text-secondary text-xs">
              {NATIVE_TOKEN_SYMBOL}
            </span>
          }
          inputMode="decimal"
          label={t("settings.monetizePage.amount")}
          onChange={(e) => {
            const next = e.target.value;
            if (DECIMAL_INPUT_PATTERN.test(next)) {
              setAmountInput(next);
            }
          }}
          placeholder={t("group.monetize.amountPlaceholder")}
          prefix={
            <Tooltip
              content={t("settings.monetizePage.payableIn").replace(
                "{symbol}",
                NATIVE_TOKEN_SYMBOL
              )}
              placement="top"
            >
              <Image
                alt={NATIVE_TOKEN_SYMBOL}
                className="size-5 rounded-full"
                height={20}
                src={`${STATIC_IMAGES_URL}/tokens/gho.svg`}
                width={20}
              />
            </Tooltip>
          }
          type="text"
          value={amountInput}
          wrapperClassName="min-h-11"
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          {simplePaymentRule && (
            <Button
              className="w-full sm:w-auto"
              loading={isSubmitting}
              onClick={() => handleUpdateRule(true)}
              outline
            >
              {t("settings.common.remove")}
            </Button>
          )}
          <Button
            className="w-full sm:w-auto"
            disabled={!Number.isFinite(amount) || amount <= 0}
            loading={isSubmitting}
            onClick={() => handleUpdateRule(false)}
          >
            {t("settings.common.update")}
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default SuperFollow;
