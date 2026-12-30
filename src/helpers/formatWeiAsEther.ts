const WEI_PER_ETHER = 10n ** 18n;

export const formatWeiAsEther = (wei: bigint): string => {
  const negative = wei < 0n;
  const absolute = negative ? -wei : wei;
  const whole = absolute / WEI_PER_ETHER;
  const fraction = absolute % WEI_PER_ETHER;
  const fractionText = fraction.toString().padStart(18, "0").replace(/0+$/, "");
  const value =
    fractionText.length > 0
      ? `${whole.toString()}.${fractionText}`
      : whole.toString();

  return negative ? `-${value}` : value;
};
