import { useApolloClient } from "@apollo/client";
import type { ChangeEvent, RefObject } from "react";
import { memo, useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import TopUpButton from "@/components/Shared/Account/TopUp/Button";
import LoginButton from "@/components/Shared/LoginButton";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import Input from "@/components/Shared/UI/Input";
import { HEY_TREASURY, NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import errorToast from "@/helpers/errorToast";
import { holdPostAction } from "@/helpers/heldPostActions";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { adjustPostStatCount } from "@/helpers/sanitizePostStatCount";
import {
  formatWalletAmount,
  parseLensTokenAmount
} from "@/helpers/walletAmountFormat";
import { usePollWhileShortOfFunds } from "@/hooks/useBalancePollInterval";
import { useLocale } from "@/hooks/useLocale";
import usePreventScrollOnNumberInput from "@/hooks/usePreventScrollOnNumberInput";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { Locale } from "@/i18n/types";
import {
  type AccountFragment,
  type PostFragment,
  type TippingAmountInput,
  useBalancesBulkQuery,
  useExecuteAccountActionMutation,
  useExecutePostActionMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const submitButtonClassName = "w-full py-1.5 text-sm font-semibold";
const MAX_TIP_AMOUNT = 1000;

const TIP_PRESET_OPTIONS: readonly {
  amount: number;
  labelKey: TranslationKey;
}[] = [
  { amount: 0.1, labelKey: "shared.amount.preset1" },
  { amount: 0.5, labelKey: "shared.amount.preset2" },
  { amount: 1, labelKey: "shared.amount.preset3" },
  { amount: 5, labelKey: "shared.amount.preset5" }
];

const formatTipFiat = (value: number, locale: Locale): string =>
  `$${formatLocaleNumber(
    value,
    {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    },
    locale
  )}`;

interface TipMenuProps {
  closePopover: () => void;
  post?: PostFragment;
  account?: AccountFragment;
}

const TipMenuReady = ({ closePopover, post, account }: TipMenuProps) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [amount, setAmount] = useState<number | null>(null);
  const [other, setOther] = useState(false);
  const handleTransactionLifecycle = useTransactionLifecycle();
  const { cache } = useApolloClient();
  const inputRef = useRef<HTMLInputElement>(null);
  usePreventScrollOnNumberInput(inputRef as RefObject<HTMLInputElement>);

  const balanceQuery = useBalancesBulkQuery({
    fetchPolicy: "no-cache",
    skip: !currentAccount?.address,
    variables: {
      request: { address: currentAccount?.address, includeNative: true }
    }
  });
  const { data: balance, loading: balanceLoading } = balanceQuery;

  const updateCache = () => {
    if (!post?.operations) {
      return;
    }

    const wasTipped = Boolean(post.operations.hasTipped);

    cache.modify({
      fields: { hasTipped: () => true },
      id: cache.identify(post.operations)
    });

    // Unique tippers only — re-tips must not inflate Post.stats.tips.
    if (wasTipped) {
      return;
    }

    const nextTips = adjustPostStatCount(post.stats?.tips, 1);
    holdPostAction(post.id, "tips", true, nextTips);
    cache.modify({
      fields: {
        stats: (existingData) => ({
          ...existingData,
          tips: Math.max(nextTips, adjustPostStatCount(existingData?.tips, 1))
        })
      },
      id: cache.identify(post)
    });
  };

  const onCompleted = () => {
    setIsSubmitting(false);
    closePopover();
    updateCache();
    toast.success(
      t("post.publish.tipped")
        .replace("{amount}", String(amount))
        .replace("{symbol}", NATIVE_TOKEN_SYMBOL)
    );
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  }, []);

  const cryptoRate = amount ?? 0;
  const nativeBalance =
    balance?.balancesBulk[0].__typename === "NativeAmount"
      ? parseLensTokenAmount(
          balance.balancesBulk[0].value,
          balance.balancesBulk[0].asset.decimals
        )
      : 0;
  const canTip = nativeBalance >= cryptoRate;
  usePollWhileShortOfFunds(balanceQuery, Boolean(balance) && !canTip);

  const [executePostAction] = useExecutePostActionMutation({
    onCompleted: async ({ executePostAction }) => {
      if (executePostAction.__typename === "ExecutePostActionResponse") {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: executePostAction
      });
    },
    onError
  });

  const [executeAccountAction] = useExecuteAccountActionMutation({
    onCompleted: async ({ executeAccountAction }) => {
      if (executeAccountAction.__typename === "ExecuteAccountActionResponse") {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: executeAccountAction
      });
    },
    onError
  });

  const handleSetAmount = (amount: number) => {
    setAmount(amount);
    setOther(false);
  };

  const onOtherAmount = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);
    setAmount(
      Number.isFinite(value) ? Math.min(Math.max(value, 0), MAX_TIP_AMOUNT) : 0
    );
  };

  const handleTip = async () => {
    if (!Number.isFinite(cryptoRate) || cryptoRate <= 0) {
      return toast.error(t("shared.tip.enterValidAmount"));
    }

    setIsSubmitting(true);
    umami.track("tip", { amount: cryptoRate });

    const tipping: TippingAmountInput = {
      native: cryptoRate.toString(),
      // 11 is a calculated value based on the referral pool of 20% and the Lens fee of 2.1% after the 1.5% lens fees cut
      referrals: [{ address: HEY_TREASURY, percent: 11 }]
    };

    if (post) {
      return executePostAction({
        variables: { request: { action: { tipping }, post: post.id } }
      });
    }

    if (account) {
      return executeAccountAction({
        variables: {
          request: { account: account.address, action: { tipping } }
        }
      });
    }
  };

  const amountDisabled = isSubmitting || !currentAccount;

  if (!currentAccount) {
    return (
      <LoginButton
        className="m-5"
        surface="tip"
        title={t("shared.tip.loginToTip")}
      />
    );
  }

  return (
    <div className="m-5 space-y-3">
      <div className="space-y-2">
        <div className="flex items-center space-x-1 text-text-secondary text-xs">
          <span>{t("shared.tip.balance")}</span>
          <span className="tabular-nums">
            {balanceLoading ? (
              <Skeleton className="h-2.5 w-14 rounded-full" />
            ) : (
              `${formatWalletAmount(nativeBalance)} ${NATIVE_TOKEN_SYMBOL}`
            )}
          </span>
        </div>
      </div>
      <div className="flex w-full items-center gap-1.5">
        {TIP_PRESET_OPTIONS.map(({ amount: presetAmount, labelKey }) => (
          <Button
            className="min-w-0 flex-1 justify-center whitespace-nowrap px-1.5 text-xs tabular-nums sm:px-2 sm:text-sm"
            disabled={amountDisabled}
            key={labelKey}
            onClick={() => handleSetAmount(presetAmount)}
            outline={other || amount !== presetAmount}
            size="sm"
          >
            {formatTipFiat(presetAmount, locale)}
          </Button>
        ))}
        <Button
          className="min-w-0 flex-1 justify-center whitespace-nowrap px-1.5 text-xs sm:px-2 sm:text-sm"
          disabled={amountDisabled}
          onClick={() => {
            setOther((current) => !current);
            setAmount(null);
          }}
          outline={!other}
          size="sm"
        >
          {t("shared.amount.other")}
        </Button>
      </div>
      {other ? (
        <div>
          <Input
            className="no-spinner"
            max={MAX_TIP_AMOUNT}
            min={0}
            onChange={onOtherAmount}
            placeholder={t("shared.amount.customPlaceholder")}
            ref={inputRef}
            type="number"
            value={amount ?? ""}
          />
        </div>
      ) : null}
      {isSubmitting || balanceLoading || canTip ? (
        <Button
          className={submitButtonClassName}
          disabled={
            (amount ?? 0) <= 0 || isSubmitting || balanceLoading || !canTip
          }
          loading={isSubmitting || balanceLoading}
          onClick={handleTip}
        >
          <b>
            {amount === null
              ? t("shared.tip.submit")
              : formatTranslation(t("shared.tip.submitLabeled"), {
                  amount: formatTipFiat(amount, locale).slice(1),
                  fiat: formatTipFiat(amount, locale),
                  symbol: NATIVE_TOKEN_SYMBOL
                })}
          </b>
        </Button>
      ) : (
        <TopUpButton
          amountToTopUp={Math.ceil(((amount ?? 0) - nativeBalance) * 20) / 20}
          className="w-full"
        />
      )}
    </div>
  );
};

const TipMenu = (props: TipMenuProps) => (
  <Web3Gate
    fallback={
      <div aria-busy="true" className="m-5 space-y-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-14 rounded" />
          <Skeleton className="h-3 w-16 rounded" />
        </div>
        <div className="flex w-full items-center gap-1.5">
          {TIP_PRESET_OPTIONS.map(({ labelKey }) => (
            <Skeleton
              className="h-8 min-w-0 flex-1 rounded-full"
              key={labelKey}
            />
          ))}
          <Skeleton className="h-8 min-w-0 flex-1 rounded-full" />
        </div>
        <Skeleton className="h-9 w-full rounded-full" />
      </div>
    }
  >
    <TipMenuReady {...props} />
  </Web3Gate>
);

export default memo(TipMenu);
