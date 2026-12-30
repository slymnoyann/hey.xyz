/**
 * Colour for a mark that has no logo art.
 *
 * LI.FI omits `logoURI` for roughly half of the tokens on newer chains, and a
 * list of identical grey initials reads as a broken image rather than as a
 * fallback. Hashing the contract address gives each token a stable colour that
 * survives re-renders and reordering, while keeping two neighbours distinct
 * often enough to scan the list.
 *
 * Lightness is fixed at 42% so white type on top clears contrast in both
 * themes: the plate does not follow the app theme, because a colour that shifted
 * with the theme would make the same token look like a different one.
 */
export const hueFromSeed = (seed: string): number => {
  let hash = 0;

  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 360;
  }

  return hash;
};

/** The inline style a fallback mark paints its disc with. */
export const identiconBackground = (seed: string): string =>
  `hsl(${hueFromSeed(seed)} 52% 42%)`;
