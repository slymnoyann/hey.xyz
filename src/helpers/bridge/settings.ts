import type { AmountUnit } from "@/helpers/bridge/amountEntry";
import type {
  BridgeProviderId,
  BridgeRoutePreference
} from "@/helpers/bridge/quotes";

export type SlippageChoice = "0.1" | "0.5" | "1" | "auto" | "custom";

/** Everything here survives a reload. Who receives does not, see below. */
export interface BridgeSettings {
  hideBalances: boolean;
  /** Leaves holdings worth less than a dollar out of the list. */
  hideDust: boolean;
  /** Carriers that are not asked for a price. */
  muted: BridgeProviderId[];
  priority: BridgeRoutePreference;
  slippage: SlippageChoice;
  slippageCustom: string;
  /** What the amounts are written in, as last left. */
  unit: AmountUnit;
}

export const BRIDGE_SETTINGS_KEY = "hey-lifi-settings";

export const BRIDGE_CARRIERS: readonly BridgeProviderId[] = [
  "lifi",
  "relay",
  "across",
  "gaszip"
];

/**
 * The recipient is deliberately no part of this: it is chosen for one transfer,
 * and a saved address that reappears on the next visit is exactly how funds get
 * sent to a stale destination without the reader looking at it again.
 */
export const DEFAULT_SETTINGS: BridgeSettings = {
  hideBalances: false,
  hideDust: false,
  muted: [],
  priority: "BEST",
  slippage: "auto",
  slippageCustom: "",
  unit: "coin"
};

/** What "back to the defaults" is about: all but how amounts are written. */
export const isDefaultSettings = (settings: BridgeSettings): boolean =>
  !settings.hideBalances &&
  !settings.hideDust &&
  settings.muted.length === 0 &&
  settings.priority === DEFAULT_SETTINGS.priority &&
  settings.slippage === DEFAULT_SETTINGS.slippage;

const SLIPPAGE_CHOICES: ReadonlySet<string> = new Set([
  "0.1",
  "0.5",
  "1",
  "auto",
  "custom"
]);

export const isSlippageChoice = (value: unknown): value is SlippageChoice =>
  typeof value === "string" && SLIPPAGE_CHOICES.has(value);

const readPriority = (
  stored: Record<string, unknown>
): BridgeRoutePreference => {
  if (
    stored.priority === "BEST" ||
    stored.priority === "CHEAPEST" ||
    stored.priority === "FASTEST"
  ) {
    return stored.priority;
  }

  // From when there were two: the other one was what everyone started with.
  return stored.route === "FASTEST" ? "FASTEST" : DEFAULT_SETTINGS.priority;
};

/** Someone has to be asked: with all of them off, nobody is. */
const readMuted = (value: unknown): BridgeProviderId[] => {
  const muted = Array.isArray(value)
    ? BRIDGE_CARRIERS.filter((carrier) => value.includes(carrier))
    : [];

  return muted.length < BRIDGE_CARRIERS.length ? muted : [];
};

export const readBridgeSettings = (): BridgeSettings => {
  if (typeof localStorage === "undefined") {
    return DEFAULT_SETTINGS;
  }

  try {
    const parsed = JSON.parse(
      localStorage.getItem(BRIDGE_SETTINGS_KEY) ?? ""
    ) as unknown;

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return DEFAULT_SETTINGS;
    }

    const stored = parsed as Record<string, unknown>;

    return {
      hideBalances: stored.hideBalances === true,
      hideDust: stored.hideDust === true,
      muted: readMuted(stored.muted),
      priority: readPriority(stored),
      slippage: isSlippageChoice(stored.slippage) ? stored.slippage : "auto",
      slippageCustom:
        typeof stored.slippageCustom === "string" ? stored.slippageCustom : "",
      unit: stored.unit === "usd" ? "usd" : "coin"
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const readPinnedBridgeChains = (key: string): number[] => {
  if (typeof localStorage === "undefined") {
    return [];
  }

  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "") as unknown;

    return Array.isArray(parsed)
      ? parsed.filter((item): item is number => typeof item === "number")
      : [];
  } catch {
    return [];
  }
};

type Slippage = Pick<BridgeSettings, "slippage" | "slippageCustom">;

/** A blank or malformed custom entry must never turn into an implicit 0.5%. */
export const slippageDecimal = (settings: Slippage): number | null => {
  if (settings.slippage === "auto") return 0.005;
  const raw =
    settings.slippage === "custom"
      ? settings.slippageCustom.trim().replace(",", ".")
      : settings.slippage;
  if (!/^(?:\d+|\d*\.\d{1,2})$/.test(raw)) return null;
  const percent = Number(raw);
  return percent > 0 && percent < 100 ? percent / 100 : null;
};

export const slippageWarning = (settings: Slippage): "high" | "low" | null => {
  const value = slippageDecimal(settings);
  if (value === null || value < 0.0005) return "low";
  return value > 0.05 ? "high" : null;
};
