import { useApolloClient } from "@apollo/client";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type { Address, Hex } from "viem";
import { useAccount, useConfig, useWaitForTransactionReceipt } from "wagmi";
import { preloadWeb3Provider } from "@/components/Common/Providers/DeferredWeb3Provider";
import WalletSelector from "@/components/Shared/Auth/WalletSelector";
import {
  AMOUNT_WELL_CLASS,
  AmountInput,
  focusWellInput,
  QuickAmounts,
  SheetDetailRow,
  sanitizeAmountInput,
  TradeNotice,
  WellValue
} from "@/components/Shared/MoneySheet/AmountParts";
import Skeleton from "@/components/Shared/Skeleton";
import { AssetChip } from "@/components/Shared/TokenizedStock/Trade/TradeSheetParts";
import Button from "@/components/Shared/UI/Button";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import { ERRORS } from "@/data/errors";
import errorToast from "@/helpers/errorToast";
import formatAddress from "@/helpers/formatAddress";
import { formatGhoFigure } from "@/helpers/formatGhoFigure";
import getTokenImage from "@/helpers/getTokenImage";
import { hapticSelection } from "@/helpers/haptics";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import isSameAddress from "@/helpers/isSameAddress";
import { parseDecimalInput } from "@/helpers/parseDecimalInput";
import {
  formatWalletAmount,
  parseLensTokenAmount
} from "@/helpers/walletAmountFormat";
import { ensureOwnerWalletConnected } from "@/helpers/walletConnectionResilience";
import { WITHDRAW_RESERVE } from "@/helpers/withdrawAmount";
import { usePollWhileShortOfFunds } from "@/hooks/useBalancePollInterval";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  BalancesBulkDocument,
  useBalancesBulkQuery,
  useDepositMutation
} from "@/indexer/generated";
import {
  type FundingToken,
  fundModalStore,
  useFundModalStore
} from "@/store/non-persisted/modal/useFundModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

interface TransferProps {
  lensAccountBalance: number;
  token?: FundingToken;
}

const PRESETS = ["1", "2", "5"];
/** A slip of the finger must not become a fortune. */
const MOST_TYPED = 1000;
/** Tokens worth a dollar; for the others the sheet knows no price. */
const DOLLAR_TOKENS = new Set(["GHO", "WGHO", "USDC"]);

/**
 * What the wallet can part with, as text for the field. GHO is also what Lens
 * takes its fees in, so of that a little stays behind.
 */
const mostOf = (balance: number, isNative: boolean): string => {
  const spendable = isNative
    ? balance - Number(WITHDRAW_RESERVE) / 1e18
    : balance;

  return String(Math.max(0, Math.floor(spendable * 1e4) / 1e4));
};

const Transfer = ({ lensAccountBalance, token }: TransferProps) => {
  const { locale, t } = useLocale();
  const navigate = useNavigate();
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const { amountToTopUp, requiredLensBalance, setShowFundModal } =
    useFundModalStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txHash, setTxHash] = useState<Hex | null>(null);
  const [input, setInput] = useState(String(amountToTopUp ?? 1));
  const { address, isConnecting, isReconnecting } = useAccount();
  const config = useConfig();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const symbol = token?.symbol ?? NATIVE_TOKEN_SYMBOL;
  const ownerAddress = currentAccount?.owner as Address | undefined;
  const ownerWalletMatches = isSameAddress(address, ownerAddress);
  const [isWalletHydrating, setIsWalletHydrating] = useState(
    () => !ownerWalletMatches
  );
  const shouldHoldWalletChooser =
    !ownerWalletMatches &&
    (isWalletHydrating || isConnecting || isReconnecting);
  const effectiveAmount = parseDecimalInput(input) ?? 0;
  /** To the cent, like every other balance on the site. */
  const figure = (amount: number): string =>
    formatGhoFigure(BigInt(Math.round(amount * 1e6)) * 10n ** 12n, locale);

  const balanceQuery = useBalancesBulkQuery({
    fetchPolicy: "no-cache",
    skip: !ownerAddress,
    variables: {
      request: {
        address: ownerAddress,
        ...(token
          ? { tokens: [token?.contractAddress] }
          : { includeNative: true })
      }
    }
  });
  const { data: balance, loading: balanceLoading } = balanceQuery;

  useEffect(() => {
    if (ownerWalletMatches) {
      setIsWalletHydrating(false);
      return;
    }

    let cancelled = false;
    setIsWalletHydrating(true);

    void (async () => {
      await preloadWeb3Provider();

      if (cancelled) {
        return;
      }

      await ensureOwnerWalletConnected(config, ownerAddress);

      if (!cancelled) {
        setIsWalletHydrating(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [config, ownerAddress, ownerWalletMatches]);

  const onCompleted = async () => {
    setInput(PRESETS[1]);
    setIsSubmitting(false);
    setTxHash(null);
    await apolloClient.refetchQueries({ include: [BalancesBulkDocument] });
    const pendingDepositSuccess =
      fundModalStore.getState().pendingDepositSuccess;
    fundModalStore.getState().clearPendingDepositSuccess();
    setShowFundModal({ showFundModal: false });
    toast.success(t("shared.topUp.depositSuccessful"));
    if (pendingDepositSuccess) {
      await pendingDepositSuccess();
    }
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  }, []);

  const { data: transactionReceipt } = useWaitForTransactionReceipt({
    hash: txHash as Hex,
    query: { enabled: Boolean(txHash) }
  });

  useEffect(() => {
    if (transactionReceipt?.status === "success") {
      onCompleted();
      return;
    }

    if (transactionReceipt?.status === "reverted") {
      setIsSubmitting(false);
      setTxHash(null);
      toast.error(t("shared.topUp.transferFailed"));
    }
  }, [transactionReceipt]);

  const [deposit] = useDepositMutation({
    onCompleted: async ({ deposit }) => {
      if (deposit.__typename === "InsufficientFunds") {
        return onError({
          message: t("common.errors.insufficientFunds"),
          name: ERRORS.SomethingWentWrong
        });
      }

      return await handleTransactionLifecycle({
        forceOwnerWallet: true,
        onCompleted: (hash) => setTxHash(hash as Hex),
        onError,
        transactionData: deposit
      });
    },
    onError
  });

  const numericOwnerWalletBalance =
    balance?.balancesBulk[0].__typename === "Erc20Amount" ||
    balance?.balancesBulk[0].__typename === "NativeAmount"
      ? parseLensTokenAmount(
          balance.balancesBulk[0].value,
          balance.balancesBulk[0].asset.decimals
        )
      : 0;
  const canDepositFromOwnerWallet =
    numericOwnerWalletBalance >= effectiveAmount;
  usePollWhileShortOfFunds(
    balanceQuery,
    Boolean(balance) && !canDepositFromOwnerWallet
  );
  const hasSufficientLensAccountBalance =
    requiredLensBalance !== undefined &&
    lensAccountBalance >= requiredLensBalance;

  const type = (value: string) => {
    const typed = sanitizeAmountInput(value, 18);

    setInput(
      (parseDecimalInput(typed) ?? 0) > MOST_TYPED ? String(MOST_TYPED) : typed
    );
  };

  const buildDepositRequest = (
    depositAmount: number,
    fundingToken?: FundingToken
  ) => {
    if (!fundingToken) {
      return { native: depositAmount.toString() };
    }

    return {
      erc20: {
        currency: fundingToken.contractAddress,
        value: depositAmount.toString()
      }
    };
  };

  const handleDeposit = useCallback(async () => {
    if (!ownerWalletMatches) {
      toast.error(t("wallet.withdraw.connectOwnerHint"));
      return;
    }

    if (effectiveAmount <= 0) {
      toast.error(t("shared.topUp.enterValidAmount"));
      return;
    }

    setIsSubmitting(true);
    umami.track("top_up", { amount: effectiveAmount, symbol });
    await deposit({
      variables: { request: buildDepositRequest(effectiveAmount, token) }
    });
  }, [deposit, effectiveAmount, ownerWalletMatches, symbol, t, token]);

  const lensAccountAddress = currentAccount?.address;
  const needsBaseEthBridge =
    !token &&
    !balanceLoading &&
    !shouldHoldWalletChooser &&
    effectiveAmount > 0 &&
    numericOwnerWalletBalance < effectiveAmount &&
    Boolean(lensAccountAddress);

  const handleBridgeBaseEthToLensGho = () => {
    if (!lensAccountAddress) {
      return;
    }

    setShowFundModal({ showFundModal: false });
    navigate(`/bridge/lens?recipient=${lensAccountAddress}`);
  };

  const handleContinueWithLensBalance = useCallback(async () => {
    const pendingDepositSuccess =
      fundModalStore.getState().pendingDepositSuccess;
    fundModalStore.getState().clearPendingDepositSuccess();
    setShowFundModal({ showFundModal: false });
    if (pendingDepositSuccess) {
      await pendingDepositSuccess();
    }
  }, [setShowFundModal]);

  const waiting = <Skeleton className="h-11 w-full rounded-full sm:h-12" />;
  let fundingAction: ReactNode;

  if (balanceLoading) {
    fundingAction = waiting;
  } else if (hasSufficientLensAccountBalance) {
    fundingAction = (
      <div className="flex flex-col gap-y-3">
        <p className="text-pretty text-sm text-text-secondary leading-relaxed">
          {formatTranslation(t("shared.topUp.sufficientLensBalance"), {
            balance: figure(lensAccountBalance),
            symbol
          })}
        </p>
        <Button
          className="w-full"
          onClick={() => void handleContinueWithLensBalance()}
          size="lg"
        >
          {t("shared.topUp.continueAction")}
        </Button>
      </div>
    );
  } else if (shouldHoldWalletChooser) {
    fundingAction = waiting;
  } else if (!ownerWalletMatches) {
    fundingAction = (
      <div className="motion-fade-in flex flex-col gap-y-3 border-border-subtle border-t pt-3">
        <p className="text-pretty font-semibold text-sm text-text-primary">
          {t("wallet.withdraw.connectOwnerHint")}
        </p>
        <WalletSelector />
        {needsBaseEthBridge ? (
          <Button
            className="w-full"
            onClick={handleBridgeBaseEthToLensGho}
            size="lg"
          >
            {t("shared.topUp.bridgeBaseToLensGho")}
          </Button>
        ) : null}
      </div>
    );
  } else if (canDepositFromOwnerWallet) {
    fundingAction = (
      <Button
        className="w-full"
        disabled={isSubmitting || effectiveAmount <= 0}
        loading={isSubmitting}
        onClick={() => void handleDeposit()}
        size="lg"
      >
        {formatTranslation(t("shared.topUp.deposit"), {
          amount: formatWalletAmount(effectiveAmount),
          symbol
        })}
      </Button>
    );
  } else if (token) {
    fundingAction = (
      <TradeNotice tone="warning">
        {t("shared.topUp.insufficientWalletBalance")}
      </TradeNotice>
    );
  } else {
    fundingAction = (
      <div className="flex flex-col gap-y-3">
        <TradeNotice tone="info">
          {t("shared.topUp.insufficientWalletBalance")}
        </TradeNotice>
        <Button
          className="w-full"
          onClick={handleBridgeBaseEthToLensGho}
          size="lg"
        >
          {t("shared.topUp.bridgeBaseToLensGho")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4 sm:p-5">
      {/* The whole panel is the field: its own line is a third of it. */}
      <div className={AMOUNT_WELL_CLASS} onClick={focusWellInput}>
        <div className="flex h-4 items-center justify-between gap-2 text-text-secondary text-xs">
          <span>{t("shared.topUp.amountLabel")}</span>
          {balanceLoading ? (
            <Skeleton className="h-3 w-28 rounded" />
          ) : (
            <span className="stock-amount truncate tabular-nums">
              {formatTranslation(t("lifi.balance"), {
                amount: `${figure(numericOwnerWalletBalance)} ${symbol}`
              })}
            </span>
          )}
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <AmountInput
            ariaLabel={t("shared.topUp.amountLabel")}
            onChange={type}
            onEnter={
              ownerWalletMatches && canDepositFromOwnerWallet
                ? () => void handleDeposit()
                : undefined
            }
            value={input}
          />
          <AssetChip iconUrl={getTokenImage(token?.symbol)} symbol={symbol} />
        </div>
        <WellValue>
          {DOLLAR_TOKENS.has(symbol)
            ? `≈ ${formatStockCurrency(effectiveAmount, locale)}`
            : null}
        </WellValue>
      </div>
      <QuickAmounts
        ariaLabel={t("shared.topUp.amountLabel")}
        disabled={isSubmitting}
        onSelect={(value) => {
          hapticSelection();
          setInput(value);
        }}
        options={[
          ...PRESETS.map((value) => ({ label: value, value })),
          {
            label: t("lifi.max"),
            value: mostOf(numericOwnerWalletBalance, !token)
          }
        ]}
        value={input}
      />
      <div>
        <SheetDetailRow label={t("lifi.sendToSelf")}>
          <span className="font-medium text-text-primary">
            {formatAddress(ownerAddress ?? null)}
          </span>
        </SheetDetailRow>
        <SheetDetailRow label={t("wallet.lensAccount")}>
          {/* What it holds, and what it will. */}
          <span className="stock-amount truncate font-medium text-text-primary">
            {effectiveAmount > 0 ? (
              <span className="font-normal text-text-secondary">
                {figure(lensAccountBalance)} →{" "}
              </span>
            ) : null}
            {figure(lensAccountBalance + effectiveAmount)} {symbol}
          </span>
        </SheetDetailRow>
      </div>
      {fundingAction}
    </div>
  );
};

export default Transfer;
