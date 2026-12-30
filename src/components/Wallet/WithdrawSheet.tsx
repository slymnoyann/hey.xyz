import { ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import { toast } from "sonner";
import type { Address, Hex } from "viem";
import { useAccount } from "wagmi";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import WalletSelector from "@/components/Shared/Auth/WalletSelector";
import {
  AMOUNT_WELL_CLASS,
  AmountInput,
  focusWellInput,
  QUICK_AMOUNT_PERCENTS,
  QuickAmounts,
  SheetDetailRow,
  sanitizeAmountInput,
  WellValue
} from "@/components/Shared/MoneySheet/AmountParts";
import MoneyFormSkeleton from "@/components/Shared/MoneySheet/MoneyFormSkeleton";
import Skeleton from "@/components/Shared/Skeleton";
import { AssetChip } from "@/components/Shared/TokenizedStock/Trade/TradeSheetParts";
import Button from "@/components/Shared/UI/Button";
import Spinner from "@/components/Shared/UI/Spinner";
import { useWithdrawReceipt } from "@/components/Wallet/useWithdrawReceipt";
import { BLOCK_EXPLORER_URL, NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import errorToast from "@/helpers/errorToast";
import formatAddress from "@/helpers/formatAddress";
import { formatGhoFigure } from "@/helpers/formatGhoFigure";
import getTokenImage from "@/helpers/getTokenImage";
import { hapticSelection } from "@/helpers/haptics";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import isSameAddress from "@/helpers/isSameAddress";
import {
  spendableWei,
  WITHDRAW_RESERVE,
  withdrawRaw,
  withdrawText
} from "@/helpers/withdrawAmount";
import { useLocale } from "@/hooks/useLocale";
import useOwnerWalletHydration from "@/hooks/useOwnerWalletHydration";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useWithdrawMutation } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

interface WithdrawSheetProps {
  balanceWei: bigint;
  /** A withdrawal on its way, if there is one. */
  hash: Hex | null;
  onSent: (hash: Hex) => void;
}

/** A share of what can go, to four decimals: nobody types eighteen. */
const shareText = (wei: bigint, percent: number): string => {
  const step = 10n ** 14n;

  return withdrawText(((wei * BigInt(percent)) / 100n / step) * step);
};

const OnItsWay = ({ hash }: { hash: Hex }) => {
  const { t } = useLocale();
  const { error, isFetching, refetch } = useWithdrawReceipt(hash);

  return (
    <div className="motion-fade-in flex flex-col items-center gap-1 px-4 pt-6 pb-5 text-center sm:px-5">
      {isFetching ? <Spinner size="md" /> : null}
      <output className="mt-3 block text-pretty font-semibold text-base text-text-primary">
        {t(error ? "experience.unconfirmed" : "lifi.statusPending")}
      </output>
      <a
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-text-secondary transition-colors duration-150 ease-standard hover:text-text-primary"
        href={`${BLOCK_EXPLORER_URL}/tx/${hash}`}
        rel="noopener noreferrer"
        target="_blank"
      >
        {t("wallet.activity.viewOnExplorer")}
        <ArrowTopRightOnSquareIcon aria-hidden className="size-icon-xs" />
      </a>
      {error ? (
        <Button
          className="mt-2 w-full"
          disabled={isFetching}
          onClick={() => void refetch()}
          size="lg"
        >
          {t("experience.checkStatus")}
        </Button>
      ) : null}
    </div>
  );
};

const WithdrawForm = ({
  balanceWei,
  onSent
}: Pick<WithdrawSheetProps, "balanceWei" | "onSent">) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const owner = currentAccount?.owner as Address | undefined;
  const { address, isConnecting, isReconnecting } = useAccount();
  const isHydrating = useOwnerWalletHydration(owner);
  const handleTransactionLifecycle = useTransactionLifecycle();
  const [amount, setAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOwnerConnected = isSameAddress(address, owner);
  const isWaitingForWallet =
    !isOwnerConnected && (isHydrating || isConnecting || isReconnecting);
  const available = spendableWei(balanceWei);
  const wei = withdrawRaw(amount);
  const isTooMuch = wei !== null && wei > available;
  const canSend = wei !== null && !isTooMuch && !isSubmitting;

  const fail = (error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  };

  const [withdraw] = useWithdrawMutation({
    onCompleted: async ({ withdraw: result }) => {
      if (result.__typename === "InsufficientFunds") {
        setIsSubmitting(false);
        toast.error(t("wallet.withdraw.insufficientFunds"));
        return;
      }

      await handleTransactionLifecycle({
        forceOwnerWallet: true,
        onCompleted: (sent) => onSent(sent as Hex),
        onError: fail,
        transactionData: result
      });
    },
    onError: (error) => fail(error as ApolloClientError)
  });

  const send = async () => {
    if (!canSend || !isOwnerConnected || wei === null) {
      return;
    }

    hapticSelection();
    setIsSubmitting(true);
    await withdraw({
      variables: { request: { native: withdrawText(wei) } }
    }).catch(() => setIsSubmitting(false));
  };

  const pick = (value: string) => {
    hapticSelection();
    setAmount(value);
  };

  return (
    <div className="flex flex-col gap-3 p-4 sm:p-5">
      {/* The whole panel is the field: its own line is a third of it. */}
      <div className={AMOUNT_WELL_CLASS} onClick={focusWellInput}>
        <div className="flex items-center justify-between gap-2 text-text-secondary text-xs">
          <span>{t("settings.monetizePage.amount")}</span>
          <span className="stock-amount truncate tabular-nums">
            {formatTranslation(t("wallet.withdraw.available"), {
              amount: formatGhoFigure(available, locale),
              symbol: NATIVE_TOKEN_SYMBOL
            })}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <AmountInput
            ariaLabel={t("settings.monetizePage.amount")}
            isInvalid={isTooMuch}
            onChange={(value) => setAmount(sanitizeAmountInput(value, 18))}
            onEnter={() => void send()}
            value={amount}
          />
          <AssetChip
            iconUrl={getTokenImage(NATIVE_TOKEN_SYMBOL)}
            symbol={NATIVE_TOKEN_SYMBOL}
          />
        </div>
        <WellValue>
          {isTooMuch ? (
            <span className="text-danger-text">
              {t("wallet.withdraw.amountExceedsBalance")}
            </span>
          ) : (
            <>≈ {formatStockCurrency(Number(wei ?? 0n) / 1e18, locale)}</>
          )}
        </WellValue>
      </div>
      <QuickAmounts
        ariaLabel={t("settings.monetizePage.amount")}
        disabled={available <= 0n || isSubmitting}
        onSelect={pick}
        options={[
          ...QUICK_AMOUNT_PERCENTS.map((percent) => ({
            label: formatLocaleNumber(
              percent / 100,
              { maximumFractionDigits: 0, style: "percent" },
              locale
            ),
            value: shareText(available, percent)
          })),
          { label: t("lifi.max"), value: withdrawText(available) }
        ]}
        value={amount}
      />
      <div>
        <SheetDetailRow label={t("lifi.recipient")}>
          <span className="truncate font-medium text-text-primary">
            {t("lifi.sendToSelf")} · {formatAddress(owner ?? null)}
          </span>
        </SheetDetailRow>
        <SheetDetailRow label={t("wallet.withdraw.kept")}>
          <span className="font-medium text-text-primary">
            {formatGhoFigure(WITHDRAW_RESERVE, locale)} {NATIVE_TOKEN_SYMBOL}
          </span>
        </SheetDetailRow>
      </div>
      {isOwnerConnected ? (
        <Button
          className="w-full"
          disabled={!canSend}
          loading={isSubmitting}
          onClick={() => void send()}
          size="lg"
        >
          {t("wallet.withdraw.title")}
        </Button>
      ) : isWaitingForWallet ? (
        <Skeleton className="h-11 w-full rounded-full sm:h-12" />
      ) : (
        <div className="motion-fade-in space-y-3 border-border-subtle border-t pt-3">
          <p className="text-pretty font-semibold text-sm text-text-primary">
            {t("wallet.withdraw.connectOwnerHint")}
          </p>
          <WalletSelector />
        </div>
      )}
    </div>
  );
};

/** GHO out of the Lens account, to the wallet that owns it. */
const WithdrawSheet = ({ balanceWei, hash, onSent }: WithdrawSheetProps) => (
  <Web3Gate fallback={<MoneyFormSkeleton />}>
    {hash ? (
      <OnItsWay hash={hash} />
    ) : (
      <WithdrawForm balanceWei={balanceWei} onSent={onSent} />
    )}
  </Web3Gate>
);

export default WithdrawSheet;
