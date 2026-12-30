import { ArrowsRightLeftIcon } from "@heroicons/react/24/outline";
import { type CSSProperties, useId } from "react";
import { ACTION_TILE } from "@/components/Shared/MoneySheet/actionTile";
import Skeleton from "@/components/Shared/Skeleton";
import RollingNumber from "@/components/Shared/UI/RollingNumber";
import StockAmountsToggle from "@/components/Stock/StockAmountsToggle";
import WalletAddressRow from "@/components/Wallet/WalletAddressRow";
import WalletDeposit from "@/components/Wallet/WalletDeposit";
import WalletTile from "@/components/Wallet/WalletTile";
import WalletWithdraw from "@/components/Wallet/WalletWithdraw";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import { formatGhoFigure } from "@/helpers/formatGhoFigure";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import type { AccountLike } from "@/types/lensFragments";
import "@/components/Stock/stock.css";

/** The card stands in the app's own light, as a loan does in USDC's blue. */
const WALLET_LIGHT = {
  "--stock-glow": "var(--color-brand-500)"
} as CSSProperties;

/** Cents, cut like the figure above them. GHO is a dollar on every network. */
const inDollars = (wei: bigint): number => Number(wei / 10n ** 16n) / 100;

interface WalletBalanceCardProps {
  account: AccountLike;
  /** Undefined until the first answer. */
  balanceWei: bigint | undefined;
  onBalanceChange: () => void;
}

/** What is in it, and the three things to do with it. */
const WalletBalanceCard = ({
  account,
  balanceWei,
  onBalanceChange
}: WalletBalanceCardProps) => {
  const { locale, t } = useLocale();
  const titleId = useId();
  const isKnown = balanceWei !== undefined;

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        SURFACE_CARD_CLASS,
        "@container relative isolate overflow-hidden"
      )}
      style={WALLET_LIGHT}
    >
      <span
        aria-hidden
        className="stock-glow pointer-events-none absolute inset-0 -z-10 opacity-15"
      />
      <div className="p-4 sm:p-5">
        <div className="flex items-center gap-1">
          <h2
            className="font-semibold text-sm text-text-secondary"
            id={titleId}
          >
            {t("wallet.balance")}
          </h2>
          <StockAmountsToggle />
        </div>
        <div className="mt-1 flex h-11 items-center gap-2 font-bold text-4xl text-text-primary tracking-tight sm:h-14 sm:text-5xl">
          {isKnown ? (
            <span className="motion-fade-in stock-amount">
              <RollingNumber text={formatGhoFigure(balanceWei, locale)} />
            </span>
          ) : (
            <Skeleton className="h-8 w-36 rounded-control sm:h-11 sm:w-48" />
          )}
          <span className="self-end pb-1.5 font-semibold text-lg sm:pb-2">
            {NATIVE_TOKEN_SYMBOL}
          </span>
        </div>
        <div className="flex h-5 items-center text-sm text-text-secondary tabular-nums">
          {isKnown ? (
            <span className="motion-fade-in stock-amount">
              ≈{" "}
              {formatStockCurrency(inDollars(balanceWei), locale, {
                minimumFractionDigits: 2
              })}
            </span>
          ) : (
            <Skeleton className="h-3 w-16 rounded" />
          )}
        </div>
        <div className={cn(ACTION_TILE.grid, "mt-4")}>
          <WalletDeposit />
          <WalletWithdraw
            balanceWei={balanceWei ?? 0n}
            onDone={onBalanceChange}
          />
          <WalletTile
            icon={ArrowsRightLeftIcon}
            label={t("wallet.bridge")}
            note={t("wallet.bridgeNote")}
            to={`/bridge/lens?recipient=${account.address}`}
          />
        </div>
      </div>
      <WalletAddressRow account={account} />
    </section>
  );
};

export default WalletBalanceCard;
