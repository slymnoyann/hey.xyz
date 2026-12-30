import type { ReactNode } from "react";
import Input from "@/components/Shared/UI/Input";
import Modal from "@/components/Shared/UI/Modal";
import Segments from "@/components/Shared/UI/Segments";
import Toggle from "@/components/Shared/UI/Toggle";
import type { BridgeProviderId } from "@/helpers/bridge/quotes";
import {
  BRIDGE_CARRIERS,
  type BridgeSettings,
  DEFAULT_SETTINGS,
  isDefaultSettings,
  slippageDecimal,
  slippageWarning
} from "@/helpers/bridge/settings";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import {
  DISABLED_CONTROL_CLASS,
  FOCUS_RING_CLASS
} from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";

interface BridgeSettingsModalProps {
  onChange: (patch: Partial<BridgeSettings>) => void;
  onClose: () => void;
  settings: BridgeSettings;
}

/** One choice: its name, the control, and what it means. */
const Setting = ({
  children,
  hint,
  title,
  tone = "plain"
}: {
  children: ReactNode;
  hint: string;
  title: string;
  tone?: "danger" | "plain" | "warning";
}) => (
  <section>
    <h3 className="font-semibold text-sm text-text-primary">{title}</h3>
    <div className="mt-2 space-y-2">{children}</div>
    {/* Two lines kept for it: another choice must not move the next one. */}
    <p
      className={cn(
        "mt-1.5 min-h-8 text-pretty text-xs",
        tone === "danger"
          ? "text-danger-text"
          : tone === "warning"
            ? "text-warning-text"
            : "text-text-secondary"
      )}
      role={tone === "danger" ? "alert" : undefined}
    >
      {hint}
    </p>
  </section>
);

const PRIORITY_HINTS: Record<BridgeSettings["priority"], TranslationKey> = {
  BEST: "lifi.routeBestHint",
  CHEAPEST: "lifi.routeCheapHint",
  FASTEST: "lifi.routeFastHint"
};

const CARRIER_NAMES: Record<BridgeProviderId, string> = {
  across: "Across",
  gaszip: "Gas.zip",
  lifi: "LI.FI",
  relay: "Relay"
};

const SwitchRow = ({
  label,
  on,
  setOn
}: {
  label: string;
  on: boolean;
  setOn: (on: boolean) => void;
}) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-sm text-text-primary">{label}</span>
    <Toggle ariaLabel={label} on={on} setOn={setOn} />
  </div>
);

const BridgeSettingsModal = ({
  onChange,
  onClose,
  settings
}: BridgeSettingsModalProps) => {
  const { locale, t } = useLocale();
  const percent = (value: number) =>
    formatLocaleNumber(
      value,
      { maximumFractionDigits: 2, style: "percent" },
      locale
    );
  const tolerance = slippageDecimal(settings);
  const warning = tolerance === null ? null : slippageWarning(settings);

  const toggleCarrier = (carrier: BridgeProviderId) => {
    const isMuted = settings.muted.includes(carrier);

    hapticSelection();
    onChange({
      muted: isMuted
        ? settings.muted.filter((other) => other !== carrier)
        : [...settings.muted, carrier]
    });
  };

  return (
    <Modal onClose={onClose} show size="sm" title={t("lifi.settings")}>
      <div className="space-y-4 p-4 sm:p-5">
        <Setting
          hint={t(PRIORITY_HINTS[settings.priority])}
          title={t("lifi.routeTitle")}
        >
          <Segments
            active={settings.priority}
            ariaLabel={t("lifi.routeTitle")}
            isDense
            isTall
            onSelect={(priority) => onChange({ priority })}
            options={[
              { key: "BEST" as const, label: t("lifi.routeBest") },
              { key: "CHEAPEST" as const, label: t("lifi.routeCheap") },
              { key: "FASTEST" as const, label: t("lifi.routeFast") }
            ]}
          />
        </Setting>

        <Setting
          hint={
            tolerance === null
              ? t("experience.invalidSlippage")
              : warning
                ? t(
                    warning === "high"
                      ? "lifi.slippageHigh"
                      : "lifi.slippageLow"
                  )
                : formatTranslation(t("lifi.slippageHint"), {
                    percent: percent(tolerance)
                  })
          }
          title={t("lifi.slippage")}
          tone={
            tolerance === null || warning === "high"
              ? "danger"
              : warning === "low"
                ? "warning"
                : "plain"
          }
        >
          <Segments
            active={settings.slippage}
            ariaLabel={t("lifi.slippage")}
            isDense
            isTall
            onSelect={(slippage) => onChange({ slippage })}
            options={[
              { key: "auto" as const, label: t("lifi.slippageAuto") },
              { key: "0.1" as const, label: percent(0.001) },
              { key: "0.5" as const, label: percent(0.005) },
              { key: "1" as const, label: percent(0.01) },
              { key: "custom" as const, label: t("lifi.custom") }
            ]}
          />
          {settings.slippage === "custom" ? (
            <Input
              aria-label={t("lifi.slippage")}
              autoComplete="off"
              autoFocus
              error={tolerance === null}
              hideError
              inputMode="decimal"
              onChange={(event) =>
                onChange({ slippageCustom: event.target.value })
              }
              placeholder={formatLocaleNumber(0.5, {}, locale)}
              prefix="%"
              value={settings.slippageCustom}
            />
          ) : null}
        </Setting>

        <Setting hint={t("lifi.carriersHint")} title={t("lifi.carriers")}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {BRIDGE_CARRIERS.map((carrier) => {
              const isOn = !settings.muted.includes(carrier);
              // Someone has to be left to ask.
              const isLast =
                isOn && settings.muted.length === BRIDGE_CARRIERS.length - 1;

              return (
                <button
                  aria-pressed={isOn}
                  className={cn(
                    "min-h-11 rounded-control px-2 font-semibold text-sm ring-1 ring-inset transition-[background-color,box-shadow,color] duration-150 ease-standard",
                    isOn
                      ? "bg-brand-500/8 text-brand-text ring-brand-500/30"
                      : "text-text-secondary ring-border-subtle hover:bg-surface-hover hover:text-text-primary",
                    FOCUS_RING_CLASS
                  )}
                  disabled={isLast}
                  key={carrier}
                  onClick={() => toggleCarrier(carrier)}
                  type="button"
                >
                  {CARRIER_NAMES[carrier]}
                </button>
              );
            })}
          </div>
        </Setting>

        <div className="border-border-subtle border-t pt-2">
          <SwitchRow
            label={t("lifi.hideBalances")}
            on={settings.hideBalances}
            setOn={(hideBalances) => onChange({ hideBalances })}
          />
          <SwitchRow
            label={t("lifi.hideDust")}
            on={settings.hideDust}
            setOn={(hideDust) => onChange({ hideDust })}
          />
        </div>

        <button
          className={cn(
            "flex min-h-11 w-full items-center justify-center rounded-full font-semibold text-sm text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary",
            DISABLED_CONTROL_CLASS,
            FOCUS_RING_CLASS
          )}
          disabled={isDefaultSettings(settings)}
          onClick={() =>
            // How amounts are written is chosen on the form, not in here.
            onChange({ ...DEFAULT_SETTINGS, unit: settings.unit })
          }
          type="button"
        >
          {t("lifi.resetSettings")}
        </button>
      </div>
    </Modal>
  );
};

export default BridgeSettingsModal;
