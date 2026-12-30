import { decodeFunctionData, maxUint256, parseAbi } from "viem";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { AAVE_STOCKS_SPOKE_ADDRESS } from "@/helpers/stockLoan/market";
import type { StockLoanPosition } from "@/helpers/stockLoan/position";
import {
  buildBorrowStep,
  buildCollateralSteps,
  buildRepaySteps,
  buildWithdrawStep,
  payoffAllowance,
  payoffBalance
} from "@/helpers/stockLoan/transactions";
import { BASE_USDC_ADDRESS } from "@/helpers/tokenizedStockTrade/chain";

const OWNER = "0x1111111111111111111111111111111111111111";
const AAPL = "0xb200000000000000000000c2e324d24d7eecd1fb";
const ABI = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)",
  "function borrow(uint256 reserveId, uint256 amount, address onBehalfOf)",
  "function multicall(bytes[] data) returns (bytes[])",
  "function repay(uint256 reserveId, uint256 amount, address onBehalfOf)",
  "function setUsingAsCollateral(uint256 reserveId, bool usingAsCollateral, address onBehalfOf)",
  "function supply(uint256 reserveId, uint256 amount, address onBehalfOf)",
  "function withdraw(uint256 reserveId, uint256 amount, address onBehalfOf)"
]);

const chain = vi.hoisted(() => ({
  allowance: 0n,
  position: null as unknown
}));

vi.mock("@/helpers/tokenizedStockTrade/swap", () => ({
  readErc20Allowance: async () => chain.allowance
}));
vi.mock("@/helpers/stockLoan/positionRead", () => ({
  readStockLoanPosition: async () => chain.position
}));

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

const read = (data: `0x${string}`) => {
  const call = decodeFunctionData({ abi: ABI, data });

  return [call.functionName, ...(call.args as readonly unknown[])];
};
const readBundle = (data: `0x${string}`) => {
  const [name, calls] = read(data);

  return name === "multicall" ? (calls as `0x${string}`[]).map(read) : null;
};

beforeEach(() => {
  chain.allowance = 0n;
  chain.position = position();
});

const addTenShares = () =>
  buildCollateralSteps({
    amount: 1_000_000_000n,
    owner: OWNER,
    reserveId: 0,
    token: AAPL
  });

describe("putting shares up", () => {
  test("allows Aave the exact amount, then supplies and switches it on", async () => {
    const [approve, supply] = await addTenShares();

    expect(approve).toMatchObject({ key: "approve", to: AAPL });
    expect(read(approve.data)).toEqual([
      "approve",
      AAVE_STOCKS_SPOKE_ADDRESS,
      1_000_000_000n
    ]);
    expect(supply).toMatchObject({
      key: "collateral",
      to: AAVE_STOCKS_SPOKE_ADDRESS
    });
    expect(readBundle(supply.data)).toEqual([
      ["supply", 0n, 1_000_000_000n, OWNER],
      ["setUsingAsCollateral", 0n, true, OWNER]
    ]);
  });

  test("asks for neither again when they are already in place", async () => {
    chain.allowance = 1_000_000_000n;
    chain.position = position({
      collateral: { [AAPL]: { amount: 5n, isCollateral: true, reserveId: 0 } }
    });
    const steps = await addTenShares();

    expect(steps.map((step) => step.key)).toEqual(["collateral"]);
    expect(read(steps[0].data)).toEqual(["supply", 0n, 1_000_000_000n, OWNER]);
  });

  test("notices shares that landed without a receipt", async () => {
    const [, supply] = await addTenShares();

    expect(await supply.isSettled()).toBe(false);
    chain.position = position({
      collateral: {
        [AAPL]: { amount: 999_999_999n, isCollateral: true, reserveId: 0 }
      }
    });
    expect(await supply.isSettled()).toBe(true);
  });
});

test("borrows from the USDC reserve, on its own", async () => {
  const step = buildBorrowStep(OWNER, 1_000_000_000n, 0n);

  expect(read(step.data)).toEqual(["borrow", 7n, 1_000_000_000n, OWNER]);
  expect(await step.isSettled()).toBe(false);
  chain.position = position({ debt: 1_000_000_001n });
  expect(await step.isSettled()).toBe(true);
});

describe("paying back", () => {
  test("a payoff asks for everything and allows for interest on the way", async () => {
    const debt = 1_000_420_000n;
    const [approve, repay] = await buildRepaySteps({
      amount: debt,
      debt,
      isPayoff: true,
      owner: OWNER
    });

    expect(approve.to).toBe(BASE_USDC_ADDRESS);
    expect(read(approve.data)[2]).toBe(payoffAllowance(debt));
    expect(payoffAllowance(debt)).toBeGreaterThan(debt);
    // Cents are enough to close a 1,000 USDC loan, not a whole dollar.
    expect(payoffBalance(debt)).toBeGreaterThan(debt);
    expect(payoffBalance(debt) - debt).toBeLessThan(50_000n);
    expect(read(repay.data)).toEqual(["repay", 7n, maxUint256, OWNER]);
    chain.position = position({ debt: 12n });
    expect(await repay.isSettled()).toBe(false);
    chain.position = position();
    expect(await repay.isSettled()).toBe(true);
  });

  test("a part payment pays exactly that part", async () => {
    const steps = await buildRepaySteps({
      amount: 406_000_000n,
      debt: 1_490_860_000n,
      isPayoff: false,
      owner: OWNER
    });

    expect(steps.map((step) => read(step.data))).toEqual([
      ["approve", AAVE_STOCKS_SPOKE_ADDRESS, 406_000_000n],
      ["repay", 7n, 406_000_000n, OWNER]
    ]);
  });
});

test("takes every collateral back in one transaction", () => {
  const step = buildWithdrawStep(
    OWNER,
    [
      { amount: null, reserveId: 0, token: AAPL },
      { amount: 5n, reserveId: 5, token: "0x5" }
    ],
    {}
  );

  expect(readBundle(step.data)).toEqual([
    ["withdraw", 0n, maxUint256, OWNER],
    ["withdraw", 5n, 5n, OWNER]
  ]);
});
