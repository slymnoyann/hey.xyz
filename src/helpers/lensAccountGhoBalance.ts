import {
  NATIVE_TOKEN_SYMBOL,
  WRAPPED_NATIVE_TOKEN_SYMBOL
} from "@/data/constants";
import type { BalancesBulkQuery } from "@/indexer/generated";

export const sumLensAccountGhoBalanceFromBulk = (
  items: BalancesBulkQuery["balancesBulk"] | undefined
): number => {
  if (!items?.length) {
    return 0;
  }

  let sum = 0;
  for (const item of items) {
    if (item.__typename === "NativeAmount") {
      if (item.asset.symbol !== NATIVE_TOKEN_SYMBOL) {
        continue;
      }
      const amount = Number(item.value);
      if (Number.isFinite(amount)) {
        sum += amount;
      }
      continue;
    }
    if (item.__typename === "Erc20Amount") {
      if (item.asset.symbol !== WRAPPED_NATIVE_TOKEN_SYMBOL) {
        continue;
      }
      const amount = Number(item.value);
      if (Number.isFinite(amount)) {
        sum += amount;
      }
    }
  }

  return sum;
};
