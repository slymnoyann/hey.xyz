import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import LoanActions from "@/components/Stock/Loan/LoanActions";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import type { StockLoanPosition } from "@/helpers/stockLoan/position";
import { LocaleProvider } from "@/hooks/useLocale";

const AAPL = "0xb200000000000000000000c2e324d24d7eecd1fb";

const market = (overrides: Partial<StockLoanMarket> = {}): StockLoanMarket => ({
  availableUsdc: 2_000_000,
  borrowApy: 3.7,
  isBorrowable: true,
  isLendable: true,
  isRegionAllowed: true,
  lendRoomUsdc: 1_000_000,
  stocks: {
    [AAPL]: {
      capLeft: 11_000,
      collateralFactor: 0.65,
      collateralRisk: 0,
      contractAddress: AAPL,
      isPaused: false,
      isSuppliable: true,
      maxPenalty: 0.055,
      priceUsd: 345.62,
      reserveId: 0,
      symbol: "AAPLc"
    }
  },
  supplyApy: 2.8,
  ...overrides
});

const position = (
  overrides: Partial<StockLoanPosition> = {}
): StockLoanPosition => ({
  collateral: {},
  debt: 0n,
  ethWei: 0n,
  health: null,
  lent: 0n,
  riskPremium: 0,
  usdcBalance: 0n,
  ...overrides
});

/** Whether each of the three can be tapped, in the order they stand in. */
const tappable = (
  props: Partial<Parameters<typeof LoanActions>[0]>
): boolean[] =>
  [
    ...renderToStaticMarkup(
      <LocaleProvider>
        <LoanActions
          isPending={false}
          market={market()}
          position={position()}
          {...props}
        />
      </LocaleProvider>
    ).matchAll(/<button([^>]*)>/g)
  ].map(([, attributes]) => !attributes.includes('disabled=""'));

const [ALL_BUT_REPAY, REPAY_OPEN] = [
  [true, true, false],
  [true, true, true]
];

describe("the three buttons of a loan", () => {
  test("stand there for whoever holds nothing, a visitor included", () => {
    expect(tappable({})).toEqual(ALL_BUT_REPAY);
    expect(tappable({ position: undefined })).toEqual(ALL_BUT_REPAY);
    expect(tappable({ canPutUp: true })).toEqual(ALL_BUT_REPAY);
  });

  test("let a loan of cents grow by cents, until there is no room", () => {
    const loan = (debt: bigint) =>
      position({
        collateral: {
          [AAPL]: { amount: 500_000n, isCollateral: true, reserveId: 0 }
        },
        debt,
        health: 1.6
      });

    expect(tappable({ position: loan(500_000n) })).toEqual(REPAY_OPEN);
    expect(tappable({ position: loan(740_000n) })).toEqual([true, false, true]);
  });

  test("close while the market takes no new loans, all but the way out", () => {
    const closed = market({ isBorrowable: false });

    expect(tappable({ market: closed })).toEqual([false, false, false]);
    expect(
      tappable({
        market: closed,
        position: position({
          collateral: {
            [AAPL]: { amount: 500_000n, isCollateral: true, reserveId: 0 }
          },
          debt: 500_000n,
          health: 2
        })
      })
    ).toEqual([true, false, true]);
  });
});
