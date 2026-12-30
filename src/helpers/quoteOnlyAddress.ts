/**
 * Prices need an address, not a signature, so a visitor without a wallet can see
 * them too. This one is nobody's, and nothing is ever sent for it: that takes a
 * connected wallet. (Gas.zip refuses the zero and burn addresses.)
 */
export const QUOTE_ONLY_ADDRESS = "0x1111111111111111111111111111111111111111";
