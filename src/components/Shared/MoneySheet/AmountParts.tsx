import {
  ArrowDownIcon,
  ArrowsUpDownIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  LockClosedIcon
} from "@heroicons/react/24/outline";
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useState
} from "react";
import RollingNumber from "@/components/Shared/UI/RollingNumber";
import cn from "@/helpers/cn";
import { FIELD_EMPHASIS_BORDER_CLASS } from "@/helpers/designSystem";
import {
  DISABLED_CONTROL_CLASS,
  FIELD_INPUT_FOCUS_RING_CLASS,
  FOCUS_RING_CLASS
} from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import {
  SHEET_WELL_CLASS,
  SURFACE_CANVAS_CLASS
} from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import "./money.css";

/**
 * What every form that moves money is built from: trades, loans, the bridge.
 * They share these pieces, so the three read as one product.
 */

/**
 * One amount panel. The pay side is the only editable field, so it is the only
 * one the focus halo lands on, but both share a fill and hairline so the two
 * read as the converting pair they are.
 *
 * The field reset matters: `@tailwindcss/forms` puts a 1px, square-cornered
 * border on every input, and leaving it in place drew a hard rectangle inside
 * these wells.
 */
export const AMOUNT_WELL_CLASS = cn(
  "rounded-control border border-border-default p-3 transition-[border-color,box-shadow] duration-150 ease-standard",
  SURFACE_CANVAS_CLASS,
  FIELD_EMPHASIS_BORDER_CLASS,
  FIELD_INPUT_FOCUS_RING_CLASS
);

const AMOUNT_CLASS = "money-amount min-w-0 font-semibold tabular-nums";

const AMOUNT_INPUT_CLASS = cn(
  AMOUNT_CLASS,
  "peer size-full border-0 bg-transparent p-0 shadow-none ring-0 outline-hidden",
  "caret-brand-500 placeholder:text-text-tertiary",
  "focus:border-0 focus:ring-0 focus-visible:border-0 focus-visible:ring-0"
);

/** A page has the room for a larger figure than a sheet. */
export type AmountSize = "page" | "sheet";

const AMOUNT_ROOM_CLASS: Record<AmountSize, string> = {
  page: "money-amount-room flex h-10 min-w-0 flex-1 items-center overflow-hidden",
  sheet:
    "money-amount-room flex h-8 min-w-0 flex-1 items-center overflow-hidden"
};

const amountStyle = (text: string, size: AmountSize): CSSProperties =>
  ({
    "--amount-length": Math.max(text.length, 1),
    "--amount-size": size === "page" ? "2rem" : "1.5rem"
  }) as CSSProperties;

export const sanitizeAmountInput = (
  value: string,
  maxDecimals: number
): string => {
  const normalized = value.replace(/,/g, ".").replace(/[^0-9.]/g, "");
  const [whole, ...fractionParts] = normalized.split(".");

  if (fractionParts.length === 0) {
    return whole;
  }

  const fraction = fractionParts.join("").slice(0, maxDecimals);

  return `${whole}.${fraction}`;
};

const useDecimalMark = (): string => {
  const { locale } = useLocale();

  return formatLocaleNumber(0.5, { minimumFractionDigits: 1 }, locale).charAt(
    1
  );
};

interface AmountInputProps {
  ariaLabel: string;
  /** More than there is. */
  isInvalid?: boolean;
  onChange: (value: string) => void;
  /** What the form's button does. */
  onEnter?: () => void;
  size?: AmountSize;
  value: string;
}

/**
 * The one editable figure of an amount well. The form keeps a plain "2.5"; the
 * field shows and takes the reader's own decimal mark, as every other figure on
 * the sheet does.
 */
export const AmountInput = ({
  ariaLabel,
  isInvalid = false,
  onChange,
  onEnter,
  size = "sheet",
  value
}: AmountInputProps) => {
  const decimalMark = useDecimalMark();

  return (
    <span className={AMOUNT_ROOM_CLASS[size]}>
      <input
        aria-invalid={isInvalid || undefined}
        aria-label={ariaLabel}
        autoComplete="off"
        className={cn(
          AMOUNT_INPUT_CLASS,
          "transition-colors duration-150 ease-standard",
          isInvalid ? "text-danger-text" : "text-text-primary"
        )}
        inputMode="decimal"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.repeat) {
            event.preventDefault();
            onEnter?.();
          }
        }}
        placeholder="0"
        style={amountStyle(value, size)}
        value={value.replace(".", decimalMark)}
      />
    </span>
  );
};

/**
 * One of a pair of amounts of which either can be typed, the other being worked
 * out. The field is always there, so a tap on a figure that was worked out puts
 * the caret in it and typing takes over; until then the figure is drawn over it,
 * and rolls to the next one like any other price.
 */
export const AmountField = ({
  ariaLabel,
  figure,
  isInvalid = false,
  isTyped,
  isWaiting = false,
  onChange,
  onEnter,
  onFocus,
  prefix = "",
  size = "sheet",
  value
}: AmountInputProps & {
  /** What was worked out, already formatted; null while there is nothing. */
  figure: string | null;
  /** This is the amount that was typed. */
  isTyped: boolean;
  isWaiting?: boolean;
  onFocus?: () => void;
  /** "$" where the amount is in dollars. */
  prefix?: string;
}) => {
  const decimalMark = useDecimalMark();
  const [isFocused, setIsFocused] = useState(false);
  const isField = isTyped || isFocused;
  const tone = isInvalid ? "text-danger-text" : "text-text-primary";
  const shown = `${prefix}${figure ?? "0"}`;

  return (
    <span
      aria-busy={isWaiting}
      className={cn(AMOUNT_ROOM_CLASS[size], "relative")}
    >
      {isField ? null : (
        <span
          aria-hidden
          className={cn(
            AMOUNT_CLASS,
            "transition-colors duration-150 ease-standard",
            figure === null ? "text-text-tertiary" : tone,
            isWaiting && "money-wait"
          )}
          style={amountStyle(shown, size)}
        >
          {/* Another unit is another figure, not one the digits roll to. */}
          <RollingNumber key={`${prefix}${figure === null}`} text={shown} />
        </span>
      )}
      <span
        className={cn(
          "money-amount flex items-center font-semibold",
          isField ? "size-full" : "absolute inset-0 opacity-0"
        )}
        style={amountStyle(`${prefix}${value}`, size)}
      >
        {prefix ? (
          <span
            aria-hidden
            className={cn(
              "transition-colors duration-150 ease-standard",
              value ? tone : "text-text-tertiary"
            )}
          >
            {prefix}
          </span>
        ) : null}
        <input
          aria-invalid={isInvalid || undefined}
          aria-label={ariaLabel}
          autoComplete="off"
          className={cn(
            AMOUNT_INPUT_CLASS,
            "transition-colors duration-150 ease-standard",
            tone
          )}
          inputMode="decimal"
          onBlur={() => setIsFocused(false)}
          onChange={(event) => onChange(event.target.value)}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.();

            // A figure nobody typed is there to be typed over.
            if (!isTyped) {
              event.currentTarget.select();
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.repeat) {
              event.preventDefault();
              onEnter?.();
            }
          }}
          placeholder="0"
          style={amountStyle(`${prefix}${value}`, size)}
          value={value.replace(".", decimalMark)}
        />
      </span>
    </span>
  );
};

/**
 * The figure that comes back. While a price is being asked for it keeps the
 * last or likely one, stepped back, and rolls to the answer: a grey block at
 * every keystroke hid the one number the reader is typing for.
 */
export const AmountFigure = ({
  empty = "0",
  isWaiting = false,
  size = "sheet",
  text
}: {
  /** What stands there while there is nothing to show. */
  empty?: string;
  isWaiting?: boolean;
  size?: AmountSize;
  /** Already formatted; null while there is nothing to show. */
  text: string | null;
}) => (
  <span aria-busy={isWaiting} className={AMOUNT_ROOM_CLASS[size]}>
    <span
      className={cn(
        AMOUNT_CLASS,
        "transition-colors duration-150 ease-standard",
        text === null ? "text-text-tertiary" : "text-text-primary",
        isWaiting && "money-wait"
      )}
      style={amountStyle(text ?? empty, size)}
    >
      <RollingNumber key={String(text === null)} text={text ?? empty} />
    </span>
  </span>
);

/**
 * Taps on the free room of a well go to its field. Without it only the figure's
 * own line answered, a third of the panel.
 */
export const focusWellInput = (event: MouseEvent<HTMLElement>) => {
  if (
    event.target instanceof Element &&
    !event.target.closest("a, button, input")
  ) {
    event.currentTarget.querySelector("input")?.focus();
  }
};

/**
 * Shares of the pay balance, on every side and asset, with Max as the last
 * chip: one row of presets instead of dollar amounts above and a lone Max
 * beside the balance.
 */
export const QUICK_AMOUNT_PERCENTS = [25, 50, 75] as const;

/** 28px chips with a vertical pad out to the 44px touch target. */
const QUICK_AMOUNT_CHIP_CLASS = cn(
  "relative inline-flex h-7 min-w-11 items-center justify-center whitespace-nowrap rounded-full px-1 font-semibold text-xs tabular-nums ring-1 ring-inset transition-[background-color,color,transform] duration-150 ease-standard before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] active:scale-95 motion-reduce:active:scale-100",
  FOCUS_RING_CLASS,
  DISABLED_CONTROL_CLASS
);

export interface QuickAmount {
  label: string;
  value: string;
}

/** A row of presets, sharing the form's width evenly. */
export const QuickAmounts = ({
  ariaLabel,
  className,
  disabled = false,
  onSelect,
  options,
  value
}: {
  ariaLabel: string;
  className?: string;
  disabled?: boolean;
  onSelect: (value: string) => void;
  options: readonly QuickAmount[];
  value: string;
}) => (
  // biome-ignore lint/a11y/useSemanticElements: a row of preset buttons; a fieldset would add a legend to the layout.
  <div
    aria-label={ariaLabel}
    className={cn("flex gap-1.5", className)}
    role="group"
  >
    {options.map((option) => {
      const isActive = !disabled && value === option.value;

      return (
        <button
          aria-pressed={isActive}
          className={cn(
            QUICK_AMOUNT_CHIP_CLASS,
            // Shares the row evenly, so the presets span the form's width.
            "flex-1",
            isActive
              ? "bg-brand-500/10 text-brand-text ring-brand-500/30"
              : "bg-surface-inset text-text-secondary ring-border-subtle hover:bg-fill-control hover:text-text-primary dark:bg-fill-control dark:ring-transparent dark:hover:bg-border-strong"
          )}
          disabled={disabled}
          key={option.label}
          onClick={() => onSelect(option.value)}
          type="button"
        >
          {option.label}
        </button>
      );
    })}
  </div>
);

/**
 * The gap between a pair of wells and the switch that sits on it. A line of its
 * own rather than the middle of the pair: a well that is a line taller than the
 * other pulled the switch off the seam.
 */
export const WellSeam = ({ children }: { children: ReactNode }) => (
  <div className="relative z-local h-2">
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
      {children}
    </div>
  </div>
);

/**
 * Sits on the seam between two amounts and swaps them, which is what its arrow
 * already promises. What is paid always stays above what comes back, so the
 * arrow makes a whole turn and ends pointing the way it did.
 */
export const SwapSidesButton = ({
  ariaLabel,
  onClick
}: {
  ariaLabel: string;
  onClick: () => void;
}) => {
  const [turns, setTurns] = useState(0);

  return (
    <button
      aria-label={ariaLabel}
      className={cn(
        FOCUS_RING_CLASS,
        "relative flex size-9 items-center justify-center rounded-full border border-border-default bg-surface-raised text-text-primary shadow-card transition-[background-color,transform] duration-150 ease-standard before:absolute before:-inset-1 before:content-[''] hover:bg-surface-hover focus-visible:bg-surface-hover active:scale-90 motion-reduce:active:scale-100 dark:bg-fill-control dark:shadow-none dark:hover:bg-surface-hover"
      )}
      onClick={() => {
        setTurns((count) => count + 1);
        onClick();
      }}
      type="button"
    >
      <ArrowDownIcon
        aria-hidden
        className="size-icon-sm transition-[rotate] duration-300 ease-standard motion-reduce:transition-none"
        style={{ rotate: `${turns * 360}deg` }}
      />
    </button>
  );
};

/** The dollars under an amount. Always there, so a well never grows. */
export const WellValue = ({ children }: { children: ReactNode }) => (
  <p className="mt-1 h-4 truncate text-text-tertiary text-xs tabular-nums">
    {children}
  </p>
);

/** The same, where a tap writes the amounts in the other unit. */
export const WellValueSwitch = ({
  ariaLabel,
  children,
  onClick
}: {
  ariaLabel: string;
  children: ReactNode;
  onClick: () => void;
}) => (
  <button
    aria-label={ariaLabel}
    className={cn(
      // 44px to touch: a little of the row above, and down to the next well.
      "group relative mt-1 flex h-4 min-w-0 max-w-full items-center gap-1 rounded text-text-secondary text-xs tabular-nums transition-colors duration-150 ease-standard before:absolute before:-inset-x-3 before:-top-2 before:-bottom-5 before:content-[''] hover:text-text-primary",
      FOCUS_RING_CLASS
    )}
    onClick={onClick}
    type="button"
  >
    <span className="truncate">{children}</span>
    <ArrowsUpDownIcon
      aria-hidden
      className="size-icon-xs shrink-0 transition-transform duration-150 ease-standard group-active:scale-75 motion-reduce:group-active:scale-100"
    />
  </button>
);

/** A label and its figure, one line, under the wells. */
export const SheetDetailRow = ({
  children,
  label
}: {
  children: ReactNode;
  label: ReactNode;
}) => (
  // In line with what stands inside the wells above, left and right.
  <div className="flex min-h-7 items-center justify-between gap-3 px-3.25 text-xs tabular-nums">
    <span className="shrink-0 text-text-secondary">{label}</span>
    {children}
  </div>
);

/**
 * Alerts get a plate instead of a bare red sentence, so a funding problem reads
 * as a state of the form rather than as stray copy above the button.
 */
const NOTICE_CLASS =
  "flex items-start gap-2 rounded-control bg-danger-600/8 px-3 py-2.5 ring-1 ring-danger-600/15 dark:ring-danger-600/20";

const NOTICE_TEXT_CLASS = "text-danger-text text-xs";

const NOTICE_NEUTRAL_CLASS = cn(
  SHEET_WELL_CLASS,
  "flex items-start gap-2 px-3 py-2.5"
);

const NOTICE_WARNING_CLASS =
  "flex items-start gap-2 rounded-control bg-warning-500/10 px-3 py-2.5 ring-1 ring-warning-500/30";

const NOTICE_TONES = {
  danger: {
    box: NOTICE_CLASS,
    Icon: ExclamationTriangleIcon,
    text: NOTICE_TEXT_CLASS
  },
  info: {
    box: NOTICE_NEUTRAL_CLASS,
    Icon: InformationCircleIcon,
    text: "text-text-secondary text-xs"
  },
  locked: {
    box: NOTICE_NEUTRAL_CLASS,
    Icon: LockClosedIcon,
    text: "text-text-secondary text-xs"
  },
  warning: {
    box: NOTICE_WARNING_CLASS,
    Icon: ExclamationTriangleIcon,
    text: "text-warning-text text-xs"
  }
} as const;

export const TradeNotice = ({
  children,
  tone = "danger"
}: {
  children: ReactNode;
  tone?: keyof typeof NOTICE_TONES;
}) => {
  const { box, Icon, text } = NOTICE_TONES[tone];

  return (
    <div className={box}>
      <Icon aria-hidden className="size-icon-sm shrink-0" />
      <p className={cn(text, "text-pretty")}>{children}</p>
    </div>
  );
};
