import { CheckIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { type ReactNode, useState } from "react";
import {
  AMOUNT_WELL_CLASS,
  AmountFigure,
  QuickAmounts,
  WellValue,
  WellValueSwitch
} from "@/components/Shared/MoneySheet/AmountParts";
import Skeleton from "@/components/Shared/Skeleton";
import type { AmountUnit } from "@/helpers/bridge/amountEntry";
import { type BridgeAsset, shortNetworkName } from "@/helpers/bridge/assets";
import type { BridgeContact } from "@/helpers/bridge/contact";
import { formatWholeUsd } from "@/helpers/bridge/format";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatUsdLabel } from "@/helpers/lifi/amount";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import BalanceLine from "./BalanceLine";
import { ChainLogo, TokenChip } from "./BridgeAssets";
import RecipientChip from "./RecipientChip";
import type { BridgeBalance } from "./useBridgeBalance";
import {
  GAS_AMOUNTS_USD,
  type GasAmountUsd,
  type GasNetwork
} from "./useGasRefuel";

/** Two rows on a phone; the rest is one tap away. */
const SHOWN = 8;
/** Less than this pays for nothing. */
const EMPTY_USD = 0.01;

const NetworkTile = ({
  isHidden,
  network: { balanceUsd, chain, isOut, isPicked, receivesUsd },
  onToggle
}: {
  isHidden: boolean;
  network: GasNetwork;
  onToggle: (chainId: number) => void;
}) => {
  const { locale, t } = useLocale();
  const isEmpty = balanceUsd !== null && balanceUsd < EMPTY_USD;

  return (
    <li>
      <button
        aria-label={chain.name}
        aria-pressed={isPicked}
        className={cn(
          "flex w-full flex-col items-center rounded-control px-0.5 pt-2 pb-1.5 transition-[background-color,transform,opacity] duration-150 ease-standard active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 motion-reduce:active:scale-100",
          isPicked ? "bg-surface-selected" : "hover:bg-surface-hover",
          FOCUS_RING_CLASS
        )}
        disabled={isOut}
        onClick={() => {
          hapticSelection();
          onToggle(chain.id);
        }}
        type="button"
      >
        <span className="relative" data-bridge-mark={`net-${chain.id}`}>
          <ChainLogo chain={chain} sizeClassName="size-10" />
          {isPicked ? (
            <span className="money-badge-in absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-brand-600 text-white ring-2 ring-surface-canvas">
              <CheckIcon
                aria-hidden
                className="size-icon-2xs"
                strokeWidth={3}
              />
            </span>
          ) : null}
        </span>
        <span
          className={cn(
            "mt-1.5 w-full truncate text-center text-xs",
            isPicked ? "font-semibold text-brand-text" : "text-text-primary"
          )}
        >
          {shortNetworkName(chain.name)}
        </span>
        <span
          className={cn(
            "motion-fade-in h-4 w-full truncate text-center text-xs tabular-nums",
            isPicked && receivesUsd !== null
              ? "font-semibold text-success-text"
              : isEmpty && !isHidden
                ? "text-warning-text"
                : "text-text-secondary"
          )}
          key={`${isPicked}|${receivesUsd === null}|${balanceUsd === null}`}
        >
          {isOut
            ? t("lifi.gasOut")
            : isPicked && receivesUsd !== null
              ? `+${formatUsdLabel(receivesUsd, locale)}`
              : balanceUsd === null || isHidden
                ? (chain.nativeToken?.symbol ?? "")
                : isEmpty
                  ? t("lifi.gasEmpty")
                  : formatUsdLabel(balanceUsd, locale)}
        </span>
      </button>
    </li>
  );
};

const TileSkeleton = () => (
  <li className="flex flex-col items-center px-0.5 pt-2 pb-1.5">
    <Skeleton className="size-10 rounded-full" />
    <span className="mt-1.5 flex h-8 items-center">
      <Skeleton className="h-3 w-12 rounded" />
    </span>
  </li>
);

export interface GasFormProps {
  balance: BridgeBalance;
  balanceText: string;
  /** Duration, cost and route, or why there is none of it. */
  children: ReactNode;
  eachUsd: GasAmountUsd;
  from: BridgeAsset;
  /** The networks did not come: say so in their place. */
  isDown: boolean;
  isHidden: boolean;
  isTooMuch: boolean;
  networks: GasNetwork[];
  onEach: (usd: GasAmountUsd) => void;
  onOpenPicker: () => void;
  onOpenRecipient: () => void;
  onPickerIntent: () => void;
  onToggle: (chainId: number) => void;
  /** Absent where the coin has no price to write dollars with. */
  onTurnUnit?: () => void;
  /** What it takes, in the unit that is on; null while nothing is picked. */
  payFigure: string | null;
  payWorth: string;
  recipient: BridgeContact | null;
  recipientAddress: string | null;
  unit: AmountUnit;
}

/**
 * Coins for the network fee, on as many networks as someone uses, in one go:
 * where to, how much for each, and what that takes.
 */
const GasForm = ({
  balance,
  balanceText,
  children,
  eachUsd,
  from,
  isDown,
  isHidden,
  isTooMuch,
  networks,
  onEach,
  onOpenPicker,
  onOpenRecipient,
  onPickerIntent,
  onToggle,
  onTurnUnit,
  payFigure,
  payWorth,
  recipient,
  recipientAddress,
  unit
}: GasFormProps) => {
  const { locale, t } = useLocale();
  const [isExpanded, setIsExpanded] = useState(false);
  // One that was picked further down stays in sight when the list is folded.
  const shown = isExpanded
    ? networks
    : [
        ...networks.slice(0, SHOWN),
        ...networks.slice(SHOWN).filter(({ isPicked }) => isPicked)
      ];

  return (
    <>
      <p className="mt-3 flex min-h-8 items-center justify-center text-balance px-2 text-center text-text-secondary text-xs">
        {t("lifi.gasIntro")}
      </p>
      <div className={cn(AMOUNT_WELL_CLASS, "mt-2.5 px-1.5 pb-1")}>
        <div className="flex h-4 items-center justify-between gap-3 px-1.5">
          <span className="shrink-0 text-text-secondary text-xs">
            {t("lifi.gasWhere")}
          </span>
          <RecipientChip
            address={recipientAddress}
            contact={recipient}
            onClick={onOpenRecipient}
          />
        </div>
        <div className="relative mt-2">
          <ul
            className={cn(
              "grid grid-cols-4 gap-0.5 sm:grid-cols-8",
              isDown && "invisible"
            )}
          >
            {networks.length > 0
              ? shown.map((network) => (
                  <NetworkTile
                    isHidden={isHidden}
                    key={network.chain.id}
                    network={network}
                    onToggle={onToggle}
                  />
                ))
              : Array.from({ length: SHOWN }, (_, index) => (
                  <TileSkeleton key={`tile-${index}`} />
                ))}
          </ul>
          {isDown ? (
            <p className="motion-fade-in absolute inset-0 flex items-center justify-center text-balance px-6 text-center text-sm text-text-secondary">
              {t("lifi.networksFailed")}
            </p>
          ) : null}
        </div>
        <button
          aria-expanded={isExpanded}
          className={cn(
            "flex min-h-10 w-full items-center justify-center gap-1 rounded-control font-semibold text-brand-text text-xs transition-colors duration-150 ease-standard hover:bg-surface-hover",
            networks.length <= SHOWN && "invisible",
            FOCUS_RING_CLASS
          )}
          onClick={() => setIsExpanded((current) => !current)}
          type="button"
        >
          {isExpanded
            ? t("lifi.showFewerNetworks")
            : formatTranslation(t("lifi.showAllNetworks"), {
                count: networks.length
              })}
          <ChevronDownIcon
            aria-hidden
            className={cn(
              "size-icon-xs transition-transform duration-200 ease-standard",
              isExpanded && "rotate-180"
            )}
          />
        </button>
      </div>

      <div className="mt-2.5 flex items-center gap-3 pl-3.25">
        <span className="shrink-0 text-text-secondary text-xs">
          {t("lifi.gasEach")}
        </span>
        <QuickAmounts
          ariaLabel={t("lifi.gasEach")}
          className="min-w-0 flex-1"
          onSelect={(value) => {
            hapticSelection();
            onEach(Number(value) as GasAmountUsd);
          }}
          options={GAS_AMOUNTS_USD.map((usd) => ({
            label: formatWholeUsd(usd, locale),
            value: String(usd)
          }))}
          value={String(eachUsd)}
        />
      </div>

      <div className={cn(AMOUNT_WELL_CLASS, "mt-2.5")}>
        <div className="flex h-4 items-center justify-between gap-3">
          <span className="shrink-0 text-text-secondary text-xs">
            {t("lifi.from")}
          </span>
          <BalanceLine
            balance={balance}
            isTooMuch={isTooMuch}
            text={balanceText}
          />
        </div>
        <div className="mt-1.5 flex h-12 items-center justify-between gap-3">
          <span
            className={cn(
              "flex min-w-0 flex-1 origin-left",
              isTooMuch && "[&_.money-amount]:text-danger-text"
            )}
            data-bridge-figure="from"
          >
            <AmountFigure
              empty={unit === "usd" ? "$0" : "0"}
              size="page"
              text={payFigure}
            />
          </span>
          <TokenChip
            ariaLabel={t("lifi.exchangeFrom")}
            asset={from}
            onClick={onOpenPicker}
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
              {payWorth}
            </WellValueSwitch>
          ) : (
            <WellValue>{payWorth}</WellValue>
          )}
        </span>
      </div>

      <div className="mt-2.5">{children}</div>
    </>
  );
};

export default GasForm;
