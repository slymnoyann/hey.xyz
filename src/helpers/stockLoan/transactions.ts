import {
  type Address,
  encodeFunctionData,
  type Hex,
  maxUint256,
  parseAbi
} from "viem";
import {
  AAVE_STOCKS_SPOKE_ADDRESS,
  AAVE_STOCKS_USDC_RESERVE_ID
} from "@/helpers/stockLoan/market";
import { readStockLoanPosition } from "@/helpers/stockLoan/positionRead";
import { BASE_USDC_ADDRESS } from "@/helpers/tokenizedStockTrade/chain";
import { readErc20Allowance } from "@/helpers/tokenizedStockTrade/swap";

/**
 * The transactions behind each loan action, encoded here rather than taken from
 * Aave's API: what a wallet is asked to sign never comes from a third party's
 * response.
 *
 * Collateral and borrowing stay separate transactions. Bundled, "shares out,
 * USDC in" is what a sale looks like to anything reading the wallet's history.
 */

export type LoanStepKey =
  | "approve"
  | "borrow"
  | "collateral"
  | "lend"
  | "repay"
  | "unlend"
  | "withdraw";

export interface LoanStep {
  data: Hex;
  /** Reads the chain for a step whose receipt the wallet never handed back. */
  isSettled: () => Promise<boolean>;
  key: LoanStepKey;
  to: Address;
}

const SPOKE_WRITE_ABI = parseAbi([
  "function borrow(uint256 reserveId, uint256 amount, address onBehalfOf)",
  "function multicall(bytes[] data) returns (bytes[])",
  "function repay(uint256 reserveId, uint256 amount, address onBehalfOf)",
  "function setUsingAsCollateral(uint256 reserveId, bool usingAsCollateral, address onBehalfOf)",
  "function supply(uint256 reserveId, uint256 amount, address onBehalfOf)",
  "function withdraw(uint256 reserveId, uint256 amount, address onBehalfOf)"
]);

const ERC20_APPROVE_ABI = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)"
]);

const USDC_RESERVE = BigInt(AAVE_STOCKS_USDC_RESERVE_ID);

const spokeCall = (
  functionName: "borrow" | "repay" | "supply" | "withdraw",
  reserveId: bigint,
  amount: bigint,
  owner: Address
): Hex =>
  encodeFunctionData({
    abi: SPOKE_WRITE_ABI,
    args: [reserveId, amount, owner],
    functionName
  });

const bundle = (calls: Hex[]): Hex =>
  calls.length === 1
    ? calls[0]
    : encodeFunctionData({
        abi: SPOKE_WRITE_ABI,
        args: [calls],
        functionName: "multicall"
      });

/** The exact amount, never an open-ended allowance. Empty when it is in place. */
export const buildApproveStep = async (
  owner: Address,
  token: Address,
  amount: bigint
): Promise<LoanStep[]> => {
  const readAllowance = () =>
    readErc20Allowance({ owner, spender: AAVE_STOCKS_SPOKE_ADDRESS, token });

  if ((await readAllowance()) >= amount) {
    return [];
  }

  return [
    {
      data: encodeFunctionData({
        abi: ERC20_APPROVE_ABI,
        args: [AAVE_STOCKS_SPOKE_ADDRESS, amount],
        functionName: "approve"
      }),
      isSettled: async () => (await readAllowance()) >= amount,
      key: "approve",
      to: token
    }
  ];
};

const collateralOf = async (owner: Address, token: Address) =>
  (await readStockLoanPosition(owner)).collateral[token.toLowerCase()];

export const buildCollateralSteps = async ({
  amount,
  owner,
  reserveId,
  token
}: {
  amount: bigint;
  owner: Address;
  reserveId: number;
  token: Address;
}): Promise<LoanStep[]> => {
  const [approve, before] = await Promise.all([
    buildApproveStep(owner, token, amount),
    collateralOf(owner, token)
  ]);
  const id = BigInt(reserveId);
  const calls = [spokeCall("supply", id, amount, owner)];

  if (!before?.isCollateral) {
    calls.push(
      encodeFunctionData({
        abi: SPOKE_WRITE_ABI,
        args: [id, true, owner],
        functionName: "setUsingAsCollateral"
      })
    );
  }

  return [
    ...approve,
    {
      data: bundle(calls),
      isSettled: async () =>
        ((await collateralOf(owner, token))?.amount ?? 0n) >
        (before?.amount ?? 0n),
      key: "collateral",
      to: AAVE_STOCKS_SPOKE_ADDRESS
    }
  ];
};

export const buildBorrowStep = (
  owner: Address,
  amount: bigint,
  debtBefore: bigint
): LoanStep => ({
  data: spokeCall("borrow", USDC_RESERVE, amount, owner),
  isSettled: async () =>
    (await readStockLoanPosition(owner)).debt > debtBefore + amount / 2n,
  key: "borrow",
  to: AAVE_STOCKS_SPOKE_ADDRESS
});

/**
 * Interest accrues between the read and the block that settles it, so paying a
 * loan off asks Aave for "all of it" and allows a tenth of a percent on top.
 * Aave only ever takes what is owed.
 */
export const payoffAllowance = (debt: bigint): bigint =>
  debt + debt / 1000n + 1n;

/**
 * What the wallet has to hold for it: the debt and a few hours of interest. Far
 * less than the allowance, which is only a ceiling, so someone who kept the USDC
 * they borrowed is not told they are short.
 */
export const payoffBalance = (debt: bigint): bigint =>
  debt + debt / 50_000n + 1n;

export const buildRepaySteps = async ({
  amount,
  debt,
  isPayoff,
  owner
}: {
  amount: bigint;
  debt: bigint;
  isPayoff: boolean;
  owner: Address;
}): Promise<LoanStep[]> => [
  ...(await buildApproveStep(
    owner,
    BASE_USDC_ADDRESS,
    isPayoff ? payoffAllowance(debt) : amount
  )),
  {
    data: spokeCall(
      "repay",
      USDC_RESERVE,
      isPayoff ? maxUint256 : amount,
      owner
    ),
    isSettled: async () => {
      const after = (await readStockLoanPosition(owner)).debt;

      return isPayoff ? after === 0n : after < debt - amount / 2n;
    },
    key: "repay",
    to: AAVE_STOCKS_SPOKE_ADDRESS
  }
];

export interface CollateralExit {
  /** Null takes everything, interest dust included. */
  amount: bigint | null;
  reserveId: number;
  token: string;
}

export const buildWithdrawStep = (
  owner: Address,
  exits: CollateralExit[],
  collateral: Record<string, { amount: bigint }>
): LoanStep => ({
  data: bundle(
    exits.map((exit) =>
      spokeCall(
        "withdraw",
        BigInt(exit.reserveId),
        exit.amount ?? maxUint256,
        owner
      )
    )
  ),
  isSettled: async () => {
    const after = (await readStockLoanPosition(owner)).collateral;

    return exits.every(
      ({ token }) =>
        (after[token]?.amount ?? 0n) < (collateral[token]?.amount ?? 0n)
    );
  },
  key: "withdraw",
  to: AAVE_STOCKS_SPOKE_ADDRESS
});

export const buildLendSteps = async (
  owner: Address,
  amount: bigint,
  lentBefore: bigint
): Promise<LoanStep[]> => [
  ...(await buildApproveStep(owner, BASE_USDC_ADDRESS, amount)),
  {
    data: spokeCall("supply", USDC_RESERVE, amount, owner),
    isSettled: async () =>
      (await readStockLoanPosition(owner)).lent > lentBefore + amount / 2n,
    key: "lend",
    to: AAVE_STOCKS_SPOKE_ADDRESS
  }
];

export const buildUnlendStep = (
  owner: Address,
  /** Null takes everything, interest included. */
  amount: bigint | null,
  lentBefore: bigint
): LoanStep => ({
  data: spokeCall("withdraw", USDC_RESERVE, amount ?? maxUint256, owner),
  isSettled: async () =>
    (await readStockLoanPosition(owner)).lent <
    lentBefore - (amount ?? lentBefore) / 2n,
  key: "unlend",
  to: AAVE_STOCKS_SPOKE_ADDRESS
});
