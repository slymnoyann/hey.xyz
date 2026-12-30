import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import { formatLocaleDecimalAmount } from "@/helpers/intl/formatLocaleNumber";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import type { PayableAmountFragment } from "@/indexer/generated";

const formatDecimalAmountLabel = (value: unknown): string | null => {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return formatLocaleDecimalAmount(amount, getInitialLocale());
};

export const formatPayableAmountLabel = (
  payable: PayableAmountFragment | null | undefined
): { amount: string; symbol: string } | null => {
  if (
    payable?.__typename !== "NativeAmount" &&
    payable?.__typename !== "Erc20Amount"
  ) {
    return null;
  }

  const amountLabel = formatDecimalAmountLabel(payable.value);

  if (!amountLabel) {
    return null;
  }

  const symbol =
    payable.asset.symbol ||
    (payable.__typename === "NativeAmount" ? NATIVE_TOKEN_SYMBOL : "");

  if (!symbol) {
    return null;
  }

  return { amount: amountLabel, symbol };
};
