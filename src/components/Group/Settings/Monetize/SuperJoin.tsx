import { useApolloClient } from "@apollo/client";
import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import { toast } from "sonner";
import BackButton from "@/components/Shared/BackButton";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import Image from "@/components/Shared/UI/Image";
import Input from "@/components/Shared/UI/Input";
import Tooltip from "@/components/Shared/UI/Tooltip";
import {
  DEFAULT_COLLECT_TOKEN,
  STATIC_IMAGES_URL,
  WRAPPED_NATIVE_TOKEN_SYMBOL
} from "@/data/constants";
import errorToast from "@/helpers/errorToast";
import { getSimplePaymentDetails } from "@/helpers/rules";
import { useLocale } from "@/hooks/useLocale";
import usePreventScrollOnNumberInput from "@/hooks/usePreventScrollOnNumberInput";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import useWaitForTransactionToComplete from "@/hooks/useWaitForTransactionToComplete";
import {
  GroupDocument,
  type GroupFragment,
  type GroupRules,
  GroupRuleType,
  useUpdateGroupRulesMutation
} from "@/indexer/generated";
import type { ApolloClientError } from "@/types/errors";

interface SuperJoinProps {
  group: GroupFragment;
}

const SuperJoin = ({ group }: SuperJoinProps) => {
  const { t } = useLocale();
  const client = useApolloClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [amount, setAmount] = useState(0);
  const handleTransactionLifecycle = useTransactionLifecycle();
  const waitForTransactionToComplete = useWaitForTransactionToComplete();
  const inputRef = useRef<HTMLInputElement>(null);
  usePreventScrollOnNumberInput(inputRef as RefObject<HTMLInputElement>);

  const simplePaymentRule = [
    ...group.rules.required,
    ...group.rules.anyOf
  ].find((rule) => rule.type === GroupRuleType.SimplePayment);
  const { amount: simplePaymentAmount } = getSimplePaymentDetails(
    group.rules as GroupRules
  );

  useEffect(() => {
    setAmount(simplePaymentAmount || 0);
  }, [simplePaymentAmount]);

  const onCompleted = async (hash: string) => {
    try {
      await waitForTransactionToComplete(hash, {
        onIndexed: () => client.refetchQueries({ include: [GroupDocument] })
      });
      toast.success(t("group.settings.updated"));
    } catch (error) {
      errorToast(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  }, []);

  const [updateGroupRules] = useUpdateGroupRulesMutation({
    onCompleted: async ({ updateGroupRules }) => {
      if (updateGroupRules.__typename === "UpdateGroupRulesResponse") {
        return onCompleted(updateGroupRules.hash);
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: updateGroupRules
      });
    },
    onError
  });

  const handleUpdateRule = async (remove: boolean) => {
    if (!remove && (!Number.isFinite(amount) || amount <= 0)) {
      return toast.error(t("shared.topUp.enterValidAmount"));
    }

    setIsSubmitting(true);

    return await updateGroupRules({
      variables: {
        request: {
          group: group.address,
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
                        erc20: {
                          currency: DEFAULT_COLLECT_TOKEN,
                          value: amount.toString()
                        },
                        recipient: group.owner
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
        icon={<BackButton path={`/g/${group.address}/settings`} />}
        title={t("group.monetize.superJoinTitle")}
      />
      <div className="m-5 flex flex-col gap-y-4">
        <Input
          className="no-spinner"
          inputMode="decimal"
          label={t("group.monetize.amount")}
          min={0}
          onChange={(e) => {
            const value = Number(e.target.value);
            setAmount(Number.isFinite(value) ? Math.max(value, 0) : 0);
          }}
          placeholder={t("group.monetize.amountPlaceholder")}
          prefix={
            <Tooltip
              content={t("settings.monetizePage.payableIn").replace(
                "{symbol}",
                WRAPPED_NATIVE_TOKEN_SYMBOL
              )}
              placement="top"
            >
              <Image
                alt={WRAPPED_NATIVE_TOKEN_SYMBOL}
                className="size-5 rounded-full"
                height={20}
                src={`${STATIC_IMAGES_URL}/tokens/gho.svg`}
                width={20}
              />
            </Tooltip>
          }
          ref={inputRef}
          type="number"
          value={amount}
        />
        <div className="flex justify-end space-x-2">
          {simplePaymentRule && (
            <Button
              loading={isSubmitting}
              onClick={() => handleUpdateRule(true)}
              outline
            >
              {t("settings.common.remove")}
            </Button>
          )}
          <Button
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

export default SuperJoin;
