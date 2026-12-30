/**
 * Look-alike "Hey" communities left out of lists, search and the composer.
 * Only listings are affected: a direct link to one still opens. The official
 * feedback community (0x2652…4e44) is not one of them.
 */
export const HIDDEN_GROUP_ADDRESSES = [
  "0x000000000000000000000000000000000000dEaD"
] as const;
