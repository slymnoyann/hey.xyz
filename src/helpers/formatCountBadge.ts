export const formatCountBadge = (count: number, cap = 99): string => {
  if (count > cap) {
    return `${cap}+`;
  }

  return String(count);
};
