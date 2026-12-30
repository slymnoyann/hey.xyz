/**
 * What a loan against stocks can carry. Pure numbers, so the slider answers on
 * every move without a request.
 *
 * Aave calls the ratio below "health factor": the collateral's borrowing power
 * over the debt. At 1 shares get sold. Readers are shown the same thing as a
 * distance, how far prices can fall first, because that is the question a
 * holder actually has.
 */

/**
 * Hey never opens a loan closer to the edge than this: prices can fall by a
 * third first. The shares are priced around the clock on weekdays only, and
 * the gap over a weekend lands in one step.
 */
export const SAFE_HEALTH = 1.5;

export interface LoanCollateral {
  /** Token units, not shares: Aave prices the token. */
  amount: number;
  collateralFactor: number;
  collateralRisk: number;
  priceUsd: number;
}

export type LoanState = "risk" | "safe" | "warn";

/** Dollars that could be borrowed before anything is sold. */
export const borrowPowerUsd = (collateral: readonly LoanCollateral[]): number =>
  collateral.reduce(
    (sum, item) => sum + item.amount * item.priceUsd * item.collateralFactor,
    0
  );

/** Down to the cent: what is printed as possible has to be. */
export const floorCents = (value: number): number =>
  Math.max(0, Math.floor(value * 100 + 1e-6) / 100);

const ceilCents = (value: number): number =>
  Math.max(0, Math.ceil(value * 100 - 1e-6) / 100);

/** Most USDC the reader can still take and stay at the safe line. */
export const safeBorrowLimit = ({
  availableUsdc,
  collateral,
  debt
}: {
  availableUsdc: number;
  collateral: readonly LoanCollateral[];
  debt: number;
}): number =>
  floorCents(
    Math.min(borrowPowerUsd(collateral) / SAFE_HEALTH - debt, availableUsdc)
  );

/** Null without debt: nothing can be sold. */
export const loanHealth = (power: number, debt: number): number | null =>
  debt > 0 ? power / debt : null;

/** How far prices can fall before shares are sold, 0–1. */
export const loanCushion = (health: number | null): number =>
  health === null ? 1 : Math.max(0, 1 - 1 / Math.max(health, 1));

export const loanStateOf = (cushion: number): LoanState =>
  cushion >= 0.25 ? "safe" : cushion >= 0.1 ? "warn" : "risk";

/** The price of the only collateral at which shares are sold. */
export const salePriceUsd = (
  priceUsd: number,
  health: number | null
): number | null => (health === null ? null : priceUsd / health);

/**
 * Extra interest riskier collateral adds, 0–1. Aave weighs only the collateral
 * needed to cover the debt, safest first.
 */
export const loanRiskPremium = (
  collateral: readonly LoanCollateral[],
  debt: number
): number => {
  let left = debt;
  let weighted = 0;

  for (const item of collateral.toSorted(
    (a, b) => a.collateralRisk - b.collateralRisk
  )) {
    const covered = Math.min(left, item.amount * item.priceUsd);
    weighted += covered * item.collateralRisk;
    left -= covered;

    if (left <= 0) {
      break;
    }
  }

  return debt > 0 ? weighted / debt : 0;
};

/** USDC to pay so the loan is back at the safe line. */
export const repayToSafe = (power: number, debt: number): number =>
  ceilCents(debt - power / SAFE_HEALTH);

/** Below this a loan is told in cents: "pay 1 USDC" is more than some owe. */
export const CENTS_BELOW_USDC = 10;

/**
 * The same as it is asked for: whole dollars for a loan of some size, cents for
 * a few dollars, and never more than is owed.
 */
export const askToSafe = (power: number, debt: number): number => {
  const round = debt < CENTS_BELOW_USDC ? ceilCents : Math.ceil;

  return Math.min(round(repayToSafe(power, debt)), round(debt));
};

/** Units of one stock to add so the loan is back at the safe line. */
export const addToSafe = (
  power: number,
  debt: number,
  stock: Pick<LoanCollateral, "collateralFactor" | "priceUsd">
): number =>
  Math.max(
    0,
    (debt * SAFE_HEALTH - power) / (stock.priceUsd * stock.collateralFactor)
  );

/** Units of one collateral that can leave with the loan still safe. */
export const removableAmount = (
  collateral: readonly LoanCollateral[],
  debt: number,
  stock: LoanCollateral
): number => {
  if (!(debt > 0)) {
    return stock.amount;
  }

  const spare = borrowPowerUsd(collateral) - debt * SAFE_HEALTH;

  return Math.max(
    0,
    Math.min(stock.amount, spare / (stock.priceUsd * stock.collateralFactor))
  );
};
