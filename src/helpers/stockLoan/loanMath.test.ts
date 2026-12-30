import { describe, expect, test } from "vitest";
import {
  addToSafe,
  askToSafe,
  borrowPowerUsd,
  type LoanCollateral,
  loanCushion,
  loanHealth,
  loanRiskPremium,
  loanStateOf,
  removableAmount,
  repayToSafe,
  SAFE_HEALTH,
  safeBorrowLimit,
  salePriceUsd
} from "@/helpers/stockLoan/loanMath";

const stock = (
  amount: number,
  priceUsd: number,
  collateralFactor = 0.65,
  collateralRisk = 0
): LoanCollateral => ({ amount, collateralFactor, collateralRisk, priceUsd });

/** Ten AAPLc at the price Aave used on 24 December 2026. */
const APPLE = stock(10, 343.86648105);

describe("safeBorrowLimit", () => {
  test("stops where prices can still fall by a third", () => {
    const limit = safeBorrowLimit({
      availableUsdc: 2_000_000,
      collateral: [APPLE],
      debt: 0
    });

    expect(limit).toBe(1490.08);
    expect(loanCushion(loanHealth(borrowPowerUsd([APPLE]), limit))).toBeCloseTo(
      1 / 3,
      4
    );
  });

  test("counts the debt already there and never offers more than the pool has", () => {
    expect(
      safeBorrowLimit({
        availableUsdc: 2_000_000,
        collateral: [APPLE],
        debt: 1000
      })
    ).toBe(490.08);
    expect(
      safeBorrowLimit({ availableUsdc: 420, collateral: [APPLE], debt: 0 })
    ).toBe(420);
    expect(
      safeBorrowLimit({ availableUsdc: 420, collateral: [APPLE], debt: 5000 })
    ).toBe(0);
  });
});

describe("cushion and state", () => {
  test("reads a health factor as the fall it survives", () => {
    const health = loanHealth(borrowPowerUsd([APPLE]), 1000);

    expect(loanCushion(health)).toBeCloseTo(0.5526, 4);
    expect(salePriceUsd(APPLE.priceUsd, health)).toBeCloseTo(153.85, 2);
    expect(loanStateOf(loanCushion(health))).toBe("safe");
  });

  test("has nothing to sell without debt", () => {
    expect(loanHealth(5000, 0)).toBeNull();
    expect(loanCushion(null)).toBe(1);
    expect(salePriceUsd(100, null)).toBeNull();
  });

  test("a health factor under one is no room, not negative room", () => {
    expect(loanCushion(0.8)).toBe(0);
    expect(loanStateOf(0)).toBe("risk");
    expect(loanStateOf(0.1)).toBe("warn");
    expect(loanStateOf(0.25)).toBe("safe");
  });
});

describe("the ways back to safe", () => {
  // The design's worked example: AAPLc fell to $250.40 under a 1,490.86 loan.
  const fallen = stock(10, 250.4);
  const power = borrowPowerUsd([fallen]);
  const debt = 1490.86;

  test("paying the suggested amount reaches the safe line", () => {
    const pay = Math.ceil(repayToSafe(power, debt));

    expect(pay).toBe(406);
    expect(loanHealth(power, debt - pay)).toBeGreaterThanOrEqual(SAFE_HEALTH);
  });

  test("asks for whole dollars, and for cents where a dollar is more than owed", () => {
    expect(askToSafe(power, debt)).toBe(Math.ceil(repayToSafe(power, debt)));
    // 0.74 USDC against $1.25 of Apple: a tenth away from being sold.
    expect(askToSafe(0.8125, 0.74)).toBe(0.2);
    expect(askToSafe(0, 0.74)).toBe(0.74);
    expect(askToSafe(0, 1406.2)).toBe(1407);
  });

  test("adding the suggested shares reaches it too", () => {
    const nvidia = stock(0, 142.72);
    const shares = Math.ceil(addToSafe(power, debt, nvidia));

    expect(shares).toBe(7);
    expect(
      loanHealth(borrowPowerUsd([fallen, { ...nvidia, amount: shares }]), debt)
    ).toBeGreaterThanOrEqual(SAFE_HEALTH);
  });
});

describe("removableAmount", () => {
  test("leaves enough behind for the loan to stay safe", () => {
    const free = removableAmount([APPLE], 1000.42, APPLE);

    expect(free).toBeCloseTo(3.28, 1);
    expect(
      loanHealth(
        borrowPowerUsd([{ ...APPLE, amount: APPLE.amount - free }]),
        1000.42
      )
    ).toBeCloseTo(SAFE_HEALTH, 6);
  });

  test("lets everything go without debt and nothing from a tight loan", () => {
    expect(removableAmount([APPLE], 0, APPLE)).toBe(10);
    expect(removableAmount([APPLE], 2000, APPLE)).toBe(0);
  });
});

test("loanRiskPremium weighs only the collateral the debt needs, safest first", () => {
  const safe = stock(1, 1000, 0.65, 0);
  const risky = stock(1, 1000, 0.4, 0.1);

  expect(loanRiskPremium([risky, safe], 500)).toBe(0);
  expect(loanRiskPremium([risky, safe], 1250)).toBeCloseTo(0.02, 6);
  expect(loanRiskPremium([risky], 100)).toBeCloseTo(0.1, 6);
  expect(loanRiskPremium([risky], 0)).toBe(0);
});
