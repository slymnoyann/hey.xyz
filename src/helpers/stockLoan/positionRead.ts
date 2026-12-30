import { type Address, formatUnits, parseAbi } from "viem";
import {
  AAVE_STOCKS_RESERVE_TOKENS,
  AAVE_STOCKS_SPOKE_ADDRESS,
  AAVE_STOCKS_USDC_RESERVE_ID
} from "@/helpers/stockLoan/market";
import type { StockLoanPosition } from "@/helpers/stockLoan/position";
import {
  BASE_USDC_ADDRESS,
  ERC20_ABI,
  EVM_ADDRESS_PATTERN,
  getBasePublicClient
} from "@/helpers/tokenizedStockTrade/chain";
import { coalesceInFlight } from "@/helpers/tokenizedStockTrade/inFlightDedupe";

const SPOKE_READ_ABI = parseAbi([
  "struct Reserve { address underlying; address hub; uint16 assetId; uint8 decimals; uint24 collateralRisk; uint8 flags; uint32 dynamicConfigKey; }",
  "struct UserAccountData { uint256 riskPremium; uint256 avgCollateralFactor; uint256 healthFactor; uint256 totalCollateralValue; uint256 totalDebtValue; uint256 activeCollateralCount; uint256 borrowedCount; }",
  "function getReserve(uint256 reserveId) view returns (Reserve)",
  "function getReserveCount() view returns (uint256)",
  "function getUserAccountData(address user) view returns (UserAccountData)",
  "function getUserReserveStatus(uint256 reserveId, address user) view returns (bool isCollateral, bool isBorrowing)",
  "function getUserSuppliedAssets(uint256 reserveId, address user) view returns (uint256)",
  "function getUserTotalDebt(uint256 reserveId, address user) view returns (uint256)"
]);

const MULTICALL3 = {
  abi: parseAbi([
    "function getEthBalance(address user) view returns (uint256)"
  ]),
  address: "0xcA11bde05977b3631167028862bE2a173976CA11"
} as const;

const spoke = {
  abi: SPOKE_READ_ABI,
  address: AAVE_STOCKS_SPOKE_ADDRESS
} as const;

/** Reserves Aave listed after the built-in list, by id. */
const listedLater = new Map<number, string>();

const readReserveTokens = async (count: number): Promise<string[]> => {
  const missing = Array.from({ length: count }, (_, id) => id).filter(
    (id) => id >= AAVE_STOCKS_RESERVE_TOKENS.length && !listedLater.has(id)
  );

  if (missing.length > 0) {
    const reserves = await getBasePublicClient().multicall({
      allowFailure: false,
      batchSize: 0,
      contracts: missing.map((id) => ({
        ...spoke,
        args: [BigInt(id)] as const,
        functionName: "getReserve" as const
      }))
    });

    missing.forEach((id, index) => {
      listedLater.set(id, reserves[index].underlying.toLowerCase());
    });
  }

  return Array.from(
    { length: count },
    (_, id) => AAVE_STOCKS_RESERVE_TOKENS[id] ?? listedLater.get(id) ?? ""
  );
};

const readReserveSides = async (owner: Address, ids: number[]) => {
  const results = await getBasePublicClient().multicall({
    allowFailure: false,
    // One request: the default splits the calldata into a dozen of them.
    batchSize: 0,
    contracts: [
      ...ids.map((id) => ({
        ...spoke,
        args: [BigInt(id), owner] as const,
        functionName: "getUserSuppliedAssets" as const
      })),
      ...ids.map((id) => ({
        ...spoke,
        args: [BigInt(id), owner] as const,
        functionName: "getUserReserveStatus" as const
      }))
    ]
  });

  return ids.map((id, index) => ({
    amount: results[index] as bigint,
    id,
    isCollateral: (
      results[ids.length + index] as readonly [boolean, boolean]
    )[0]
  }));
};

const readStockLoanPositionUncached = async (
  owner: Address
): Promise<StockLoanPosition> => {
  const client = getBasePublicClient();
  const knownIds = AAVE_STOCKS_RESERVE_TOKENS.map((_, id) => id);
  const [[reserveCount, account, debt, usdcBalance, ethWei], knownSides] =
    await Promise.all([
      client.multicall({
        allowFailure: false,
        batchSize: 0,
        contracts: [
          { ...spoke, functionName: "getReserveCount" },
          { ...spoke, args: [owner], functionName: "getUserAccountData" },
          {
            ...spoke,
            args: [BigInt(AAVE_STOCKS_USDC_RESERVE_ID), owner],
            functionName: "getUserTotalDebt"
          },
          {
            abi: ERC20_ABI,
            address: BASE_USDC_ADDRESS,
            args: [owner],
            functionName: "balanceOf"
          },
          { ...MULTICALL3, args: [owner], functionName: "getEthBalance" }
        ]
      }),
      readReserveSides(owner, knownIds)
    ]);
  const count = Number(reserveCount);
  const laterIds = Array.from(
    { length: Math.max(0, count - knownIds.length) },
    (_, index) => knownIds.length + index
  );
  const [tokens, laterSides] = await Promise.all([
    readReserveTokens(count),
    laterIds.length > 0 ? readReserveSides(owner, laterIds) : []
  ]);
  const collateral: StockLoanPosition["collateral"] = {};
  let lent = 0n;

  for (const side of [...knownSides, ...laterSides]) {
    if (side.id === AAVE_STOCKS_USDC_RESERVE_ID) {
      lent = side.amount;
    } else if (side.amount > 0n && tokens[side.id]) {
      collateral[tokens[side.id]] = {
        amount: side.amount,
        isCollateral: side.isCollateral,
        reserveId: side.id
      };
    }
  }

  return {
    collateral,
    debt,
    ethWei,
    // `type(uint256).max` without debt, which would print as a huge figure.
    health: debt > 0n ? Number(formatUnits(account.healthFactor, 18)) : null,
    lent,
    riskPremium: Number(account.riskPremium) / 10_000,
    usdcBalance
  };
};

/**
 * Everything the wallet has in Aave's stock market, straight from the chain.
 * A failed call fails the whole read: a missing collateral row would print a
 * smaller portfolio than the owner has.
 */
export const readStockLoanPosition = (
  owner: string
): Promise<StockLoanPosition> => {
  if (!EVM_ADDRESS_PATTERN.test(owner)) {
    return Promise.reject(new Error("Invalid owner"));
  }

  return coalesceInFlight(`stock-loan:${owner.toLowerCase()}`, () =>
    readStockLoanPositionUncached(owner as Address)
  );
};
