export const isPremiumSubscriptionActive = (expiryUnix: bigint): boolean => {
  if (expiryUnix === 0n) {
    return false;
  }

  return expiryUnix > BigInt(Math.floor(Date.now() / 1000));
};
