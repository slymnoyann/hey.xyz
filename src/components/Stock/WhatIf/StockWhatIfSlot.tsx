import { type ComponentProps, lazy, Suspense, useState } from "react";
import StockWhatIfSkeleton from "@/components/Stock/WhatIf/StockWhatIfSkeleton";
import {
  getLoadedStockWhatIf,
  loadStockWhatIf
} from "@/helpers/loadStockWhatIf";

const LazyStockWhatIf = lazy(loadStockWhatIf);

/** "What if", at once when its code is already here, else after its outline. */
const StockWhatIfSlot = (props: ComponentProps<typeof LazyStockWhatIf>) => {
  const [Loaded] = useState(getLoadedStockWhatIf);

  return Loaded ? (
    <Loaded {...props} />
  ) : (
    <Suspense
      fallback={
        <StockWhatIfSkeleton
          isSingle={!props.showBuy}
          titleId={props.titleId}
        />
      }
    >
      <LazyStockWhatIf {...props} />
    </Suspense>
  );
};

export default StockWhatIfSlot;
