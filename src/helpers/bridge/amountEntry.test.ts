import { describe, expect, it } from "vitest";
import {
  amountText,
  enterAmount,
  enterCoins,
  moveAmount,
  NO_AMOUNT,
  toCoinText,
  toDollarText
} from "@/helpers/bridge/amountEntry";

const eth = { decimals: 18, priceUsd: 1557.67 };
const usdc = { decimals: 6, priceUsd: 0.9998 };

describe("toCoinText", () => {
  it("keeps six figures that matter and never rounds up", () => {
    expect(toCoinText(0.012847199, 18)).toBe("0.0128471");
    expect(toCoinText(1557.679, 18)).toBe("1557.67");
    expect(toCoinText(50, 6)).toBe("50");
    expect(toCoinText(0, 18)).toBe("");
    expect(toCoinText(Number.NaN, 18)).toBe("");
  });

  it("goes no further than the coin does", () => {
    expect(toCoinText(0.0123456789, 6)).toBe("0.012345");
    expect(toCoinText(12.9, 0)).toBe("12");
  });
});

describe("toDollarText", () => {
  it("writes cents, and more only where cents say nothing", () => {
    expect(toDollarText(77.8737)).toBe("77.87");
    expect(toDollarText(50)).toBe("50");
    expect(toDollarText(100)).toBe("100");
    expect(toDollarText(0.5)).toBe("0.5");
    expect(toDollarText(0.00423)).toBe("0.0042");
    expect(toDollarText(0)).toBe("");
  });
});

describe("an amount in dollars", () => {
  const entry = enterAmount({ side: "from", text: "50", unit: "usd" }, eth);

  it("is counted in coins once, when it is typed", () => {
    expect(entry.coins).toBe("0.0320992");
    expect(amountText(entry, "usd", 1700)).toBe("50");
    expect(amountText(entry, "coin", 1700)).toBe("0.0320992");
  });

  it("comes to the same when the unit goes there and back", () => {
    const typed = enterAmount(
      { side: "from", text: "0.05", unit: "coin" },
      eth
    );

    expect(amountText(typed, "usd", eth.priceUsd)).toBe("77.88");
    expect(amountText(typed, "coin", eth.priceUsd)).toBe("0.05");
    expect(typed.coins).toBe("0.05");
  });

  it("stays the same money when the coin changes", () => {
    expect(moveAmount(entry, usdc)).toEqual({
      coins: "50.01",
      side: "from",
      text: "50",
      unit: "usd"
    });
  });

  it("waits for a price where there is none yet", () => {
    const waiting = enterAmount(
      { side: "to", text: "20", unit: "usd" },
      { decimals: 18, priceUsd: null }
    );

    expect(waiting.coins).toBe("");
    expect(moveAmount(waiting, eth).coins).toBe("0.0128396");
  });
});

describe("an amount in coins", () => {
  it("keeps its figure for another coin, as far as that one goes", () => {
    const entry = enterAmount(
      { side: "from", text: "0.0512345678", unit: "coin" },
      eth
    );

    expect(moveAmount(entry, usdc)).toMatchObject({
      coins: "0.051234",
      text: "0.051234"
    });
    expect(moveAmount(NO_AMOUNT, usdc)).toEqual(NO_AMOUNT);
  });
});

describe("enterCoins", () => {
  it("sends a balance to the last coin, whatever the field shows", () => {
    expect(enterCoins("1.234123", "from", "usd", eth)).toEqual({
      coins: "1.234123",
      side: "from",
      text: "1922.36",
      unit: "usd"
    });
  });

  it("falls back to coins without a price", () => {
    expect(
      enterCoins("3", "from", "usd", { decimals: 18, priceUsd: null })
    ).toMatchObject({ text: "3", unit: "coin" });
  });
});
