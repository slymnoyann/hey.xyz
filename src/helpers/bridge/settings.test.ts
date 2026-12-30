import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BRIDGE_CARRIERS,
  BRIDGE_SETTINGS_KEY,
  DEFAULT_SETTINGS,
  isDefaultSettings,
  isSlippageChoice,
  readBridgeSettings,
  slippageWarning
} from "@/helpers/bridge/settings";

const store = (value: unknown) =>
  localStorage.setItem(BRIDGE_SETTINGS_KEY, JSON.stringify(value));

describe("readBridgeSettings", () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value)
    });
  });

  it("starts from the defaults and gives back what was kept", () => {
    expect(readBridgeSettings()).toEqual(DEFAULT_SETTINGS);

    const kept = {
      ...DEFAULT_SETTINGS,
      hideDust: true,
      muted: ["across"],
      priority: "CHEAPEST",
      slippage: "1",
      unit: "usd"
    };
    store(kept);
    expect(readBridgeSettings()).toEqual(kept);
  });

  it("understands what was kept before there was a middle way", () => {
    store({ hideBalances: true, route: "FASTEST", slippage: "0.5" });
    expect(readBridgeSettings()).toMatchObject({
      hideBalances: true,
      priority: "FASTEST",
      slippage: "0.5",
      unit: "coin"
    });

    store({ route: "CHEAPEST" });
    expect(readBridgeSettings().priority).toBe("BEST");
  });

  it("never comes back with nobody to ask", () => {
    store({ muted: [...BRIDGE_CARRIERS] });
    expect(readBridgeSettings().muted).toEqual([]);

    store({ muted: ["relay", "somebody", 3] });
    expect(readBridgeSettings().muted).toEqual(["relay"]);
  });

  it("falls back on anything that is not settings", () => {
    for (const raw of ["{", "null", "[]", "3"]) {
      localStorage.setItem(BRIDGE_SETTINGS_KEY, raw);
      expect(readBridgeSettings()).toEqual(DEFAULT_SETTINGS);
    }
  });

  it("does not know who receives", () => {
    store({ ...DEFAULT_SETTINGS, recipient: "0x7Ed2" });
    expect(JSON.stringify(readBridgeSettings())).not.toContain("0x7Ed2");
  });
});

describe("isDefaultSettings", () => {
  it("does not mind how amounts are written", () => {
    expect(isDefaultSettings({ ...DEFAULT_SETTINGS, unit: "usd" })).toBe(true);
    expect(isDefaultSettings({ ...DEFAULT_SETTINGS, muted: ["lifi"] })).toBe(
      false
    );
    expect(isDefaultSettings({ ...DEFAULT_SETTINGS, slippage: "1" })).toBe(
      false
    );
  });
});

describe("isSlippageChoice", () => {
  it("accepts only the offered choices", () => {
    for (const choice of ["auto", "0.1", "0.5", "1", "custom"]) {
      expect(isSlippageChoice(choice)).toBe(true);
    }
  });

  it("rejects anything else a stale payload might hold", () => {
    for (const value of ["2", "", null, undefined, 1, {}]) {
      expect(isSlippageChoice(value)).toBe(false);
    }
  });
});

describe("slippageWarning", () => {
  it("warns on zero or negative custom slippage", () => {
    expect(slippageWarning({ slippage: "custom", slippageCustom: "-5" })).toBe(
      "low"
    );
    expect(slippageWarning({ slippage: "custom", slippageCustom: "0" })).toBe(
      "low"
    );
  });

  it("warns on high custom slippage and passes normal values", () => {
    expect(slippageWarning({ slippage: "custom", slippageCustom: "10" })).toBe(
      "high"
    );
    expect(
      slippageWarning({ slippage: "custom", slippageCustom: "0.5" })
    ).toBeNull();
  });
});
