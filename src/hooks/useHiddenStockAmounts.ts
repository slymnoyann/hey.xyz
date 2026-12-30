import { useLayoutEffect } from "react";
import { useStockPrivacyStore } from "@/store/persisted/useStockPrivacyStore";

/**
 * Blurs every `.stock-amount` while the reader wants their amounts hidden.
 *
 * Marked on the document: the breakdown and the ledger open in dialogs, which
 * hang off the body, out of reach of an attribute on the page itself.
 */
const useHiddenStockAmounts = (): void => {
  const { areAmountsHidden } = useStockPrivacyStore();

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute(
      "data-amounts-hidden",
      areAmountsHidden
    );
  }, [areAmountsHidden]);
};

export default useHiddenStockAmounts;
