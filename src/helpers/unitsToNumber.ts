/**
 * Token units as a plain number: `viem`'s `formatUnits` read as one, without the
 * 85 KB that import cost a visitor of the stock pages who has no wallet at all.
 *
 * Written as a decimal and left to the engine to read, so it rounds once.
 */
export const unitsToNumber = (units: bigint, decimals: number): number =>
  Number(`${units}e-${decimals}`);
