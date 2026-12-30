import { type CSSProperties, type ReactNode, useState } from "react";
import {
  AMOUNT_WELL_CLASS,
  AmountField,
  focusWellInput,
  type QuickAmount,
  QuickAmounts,
  SwapSidesButton,
  sanitizeAmountInput,
  WellSeam,
  WellValue,
  WellValueSwitch
} from "@/components/Shared/MoneySheet/AmountParts";
import Spinner from "@/components/Shared/UI/Spinner";
import type { AmountUnit } from "@/helpers/bridge/amountEntry";
import {
  type BridgePair,
  type BridgeSide,
  isSameCoin
} from "@/helpers/bridge/assets";
import type { BridgeContact } from "@/helpers/bridge/contact";
import { formatAssetUnits } from "@/helpers/bridge/format";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import BalanceLine from "./BalanceLine";
import { TokenChip } from "./BridgeAssets";
import RecipientChip from "./RecipientChip";
import type { BridgeBalance } from "./useBridgeBalance";
import "@/components/Shared/MoneySheet/money.css";
import "./bridge.css";

/** More places than anyone types dollars with. */
const DOLLAR_DECIMALS = 8;

/**
 * A ring that runs out as the price does; a new price starts it over, and a tap
 * asks for one right away.
 */
const PriceClock = ({
  expiresAt,
  isQuoting,
  onRefresh
}: {
  expiresAt: number | null;
  isQuoting: boolean;
  onRefresh: () => void;
}) => {
  const { t } = useLocale();

  if (isQuoting || expiresAt === null) {
    return (
      <span className="flex size-4 shrink-0 items-center justify-center">
        {isQuoting ? <Spinner size="xs" /> : null}
      </span>
    );
  }

  return (
    <button
      aria-label={t("lifi.refreshPrice")}
      className={cn(
        "relative flex size-4 shrink-0 items-center justify-center rounded-full transition-transform duration-150 ease-standard before:absolute before:-top-5 before:-right-3 before:-bottom-2 before:-left-1 before:content-[''] active:scale-75 motion-reduce:active:scale-100",
        FOCUS_RING_CLASS
      )}
      onClick={onRefresh}
      title={t("lifi.quoteAria")}
      type="button"
    >
      <PriceRing expiresAt={expiresAt} key={expiresAt} />
    </button>
  );
};

const PriceRing = ({ expiresAt }: { expiresAt: number }) => {
  const [timeLeft] = useState(() => Math.max(0, expiresAt - Date.now()));

  return (
    <svg aria-hidden="true" className="size-4 -rotate-90" viewBox="0 0 16 16">
      <circle
        className="stroke-border-strong/50"
        cx="8"
        cy="8"
        fill="none"
        r="6.5"
        strokeWidth="2"
      />
      <circle
        className="bridge-time stroke-brand-text"
        cx="8"
        cy="8"
        fill="none"
        pathLength={1}
        r="6.5"
        strokeWidth="2"
        style={{ "--bridge-time-left": `${timeLeft}ms` } as CSSProperties}
      />
    </svg>
  );
};

/** What one coin is worth in the other. A tap turns it around. */
const RateLine = ({
  pair: { from, to },
  rate
}: {
  pair: BridgePair;
  /** Coins received for one paid. */
  rate: number | null;
}) => {
  const { locale, t } = useLocale();
  const [isTurned, setIsTurned] = useState(false);

  if (!(rate && from.token && to.token) || isSameCoin(from.token, to.token)) {
    return null;
  }

  const [one, other] = isTurned
    ? [to.token.symbol, from.token.symbol]
    : [from.token.symbol, to.token.symbol];

  return (
    <button
      className={cn(
        "relative min-w-0 rounded text-text-secondary transition-colors duration-150 ease-standard before:absolute before:-inset-x-3 before:-top-2 before:-bottom-5 before:content-[''] hover:text-text-primary",
        FOCUS_RING_CLASS
      )}
      onClick={() => setIsTurned((current) => !current)}
      type="button"
    >
      <span className="motion-fade-in block truncate" key={String(isTurned)}>
        {formatTranslation(t("lifi.rateLine"), {
          from: one,
          rate: formatAssetUnits(isTurned ? 1 / rate : rate, locale),
          to: other
        })}
      </span>
    </button>
  );
};

/** One of the two amounts, as its well shows it. */
export interface AmountView {
  /** What was worked out, formatted; null while there is nothing to show. */
  figure: string | null;
  /** This is the one that was typed. */
  isTyped: boolean;
  isWaiting: boolean;
  /** As its field takes it. */
  text: string;
  /** The same in the other unit. */
  worth: string;
}

export interface BridgeFormProps {
  balance: BridgeBalance;
  balanceText: string;
  /** Duration, cost and route, or why there is none of it. */
  children: ReactNode;
  /** Of the price on screen, or null while there is none to run out. */
  expiresAt: number | null;
  isQuickDisabled: boolean;
  isQuoting: boolean;
  isTooMuch: boolean;
  onAmountChange: (side: BridgeSide, text: string) => void;
  /** Someone is about to type. */
  onAmountFocus: () => void;
  onEnter?: () => void;
  onMax: () => void;
  onOpenPicker: (side: BridgeSide) => void;
  onOpenRecipient: () => void;
  onPickerIntent: () => void;
  onQuickAmount: (key: string) => void;
  onRefresh: () => void;
  onSwapSides: () => void;
  /** Absent where a coin has no price to write dollars with. */
  onTurnUnit?: () => void;
  pair: BridgePair;
  pay: AmountView;
  quickAmount: string;
  quickAmounts: readonly QuickAmount[];
  rate: number | null;
  receive: AmountView;
  recipient: BridgeContact | null;
  recipientAddress: string | null;
  unit: AmountUnit;
}

const BridgeForm = ({
  balance,
  balanceText,
  children,
  expiresAt,
  isQuickDisabled,
  isQuoting,
  isTooMuch,
  onAmountChange,
  onAmountFocus,
  onEnter,
  onMax,
  onOpenPicker,
  onOpenRecipient,
  onPickerIntent,
  onQuickAmount,
  onRefresh,
  onSwapSides,
  onTurnUnit,
  pair,
  pay,
  quickAmount,
  quickAmounts,
  rate,
  receive,
  recipient,
  recipientAddress,
  unit
}: BridgeFormProps) => {
  const { t } = useLocale();
  const { from, to } = pair;
  const prefix = unit === "usd" ? "$" : "";

  const field = (
    side: BridgeSide,
    { figure, isTyped, isWaiting, text }: AmountView
  ) => (
    <AmountField
      ariaLabel={t(side === "from" ? "lifi.from" : "lifi.receive")}
      figure={figure}
      isInvalid={side === "from" && isTooMuch}
      isTyped={isTyped}
      isWaiting={isWaiting}
      onChange={(value) =>
        onAmountChange(
          side,
          sanitizeAmountInput(
            value,
            unit === "usd"
              ? DOLLAR_DECIMALS
              : (pair[side].token?.decimals ?? 18)
          )
        )
      }
      onEnter={onEnter}
      onFocus={onAmountFocus}
      prefix={prefix}
      size="page"
      value={text}
    />
  );

  return (
    <>
      <QuickAmounts
        ariaLabel={t("tokenizedStock.trade.quickAmountsAria")}
        className="mt-4"
        disabled={isQuickDisabled}
        onSelect={onQuickAmount}
        options={quickAmounts}
        value={quickAmount}
      />

      <div className="mt-2.5">
        <div
          className={cn(AMOUNT_WELL_CLASS, "cursor-text")}
          onClick={focusWellInput}
        >
          <div className="flex h-4 items-center justify-between gap-3">
            <span className="shrink-0 text-text-secondary text-xs">
              {t("lifi.from")}
            </span>
            <BalanceLine
              balance={balance}
              isTooMuch={isTooMuch}
              onMax={onMax}
              text={balanceText}
            />
          </div>
          <div className="mt-1.5 flex h-12 items-center justify-between gap-3">
            <span
              className="flex min-w-0 flex-1 origin-left"
              data-bridge-figure="from"
            >
              {field("from", pay)}
            </span>
            <TokenChip
              ariaLabel={t("lifi.exchangeFrom")}
              asset={from}
              onClick={() => onOpenPicker("from")}
              onIntent={onPickerIntent}
              side="from"
            />
          </div>
          <span
            className="flex w-max max-w-full origin-left"
            data-bridge-worth="from"
          >
            {onTurnUnit ? (
              <WellValueSwitch
                ariaLabel={t(
                  unit === "usd" ? "lifi.writeCoins" : "lifi.writeDollars"
                )}
                onClick={onTurnUnit}
              >
                {pay.worth}
              </WellValueSwitch>
            ) : (
              <WellValue>{pay.worth}</WellValue>
            )}
          </span>
        </div>

        <WellSeam>
          <SwapSidesButton
            ariaLabel={t("lifi.swapDirection")}
            onClick={onSwapSides}
          />
        </WellSeam>

        <div className={AMOUNT_WELL_CLASS}>
          <div className="flex h-4 items-center justify-between gap-3">
            <span className="shrink-0 text-text-secondary text-xs">
              {t("lifi.receive")}
            </span>
            <span className="flex min-w-0 items-center gap-2">
              <RecipientChip
                address={recipientAddress}
                contact={recipient}
                onClick={onOpenRecipient}
              />
              <PriceClock
                expiresAt={expiresAt}
                isQuoting={isQuoting}
                onRefresh={onRefresh}
              />
            </span>
          </div>
          <div className="mt-1.5 flex h-12 items-center justify-between gap-3">
            <span
              className="flex min-w-0 flex-1 origin-left"
              data-bridge-figure="to"
            >
              {field("to", receive)}
            </span>
            <TokenChip
              ariaLabel={t("lifi.exchangeTo")}
              asset={to}
              onClick={() => onOpenPicker("to")}
              onIntent={onPickerIntent}
              side="to"
            />
          </div>
          <div className="mt-1 flex h-4 justify-between gap-3 text-xs tabular-nums">
            <span
              className="min-w-0 shrink-0 origin-left truncate text-text-secondary"
              data-bridge-worth="to"
            >
              {receive.worth}
            </span>
            <RateLine pair={pair} rate={rate} />
          </div>
        </div>
      </div>

      <div className="mt-2.5">{children}</div>
    </>
  );
};

export default BridgeForm;
