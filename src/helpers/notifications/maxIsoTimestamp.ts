export const maxIsoTimestamp = (first: string, second: string): string =>
  new Date(first) >= new Date(second) ? first : second;
