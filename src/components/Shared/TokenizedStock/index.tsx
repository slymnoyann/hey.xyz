import { lazy, Suspense, useEffect, useRef, useState } from "react";
import TokenizedStockCardSkeleton from "@/components/Shared/TokenizedStock/TokenizedStockCardSkeleton";
import type { TokenizedStockCatalogToken } from "@/helpers/tokenizedStocks";

/**
 * Deliberately the only thing this module exports. Mount sites import the
 * boundary eagerly, and everything the card needs (chart, trade links, icon
 * set) stays behind this `import()` so none of it can land in the main chunk
 * that `pnpm check:js-budget` guards.
 */
const TokenizedStockCard = lazy(
  () => import("@/components/Shared/TokenizedStock/TokenizedStockCard")
);

interface TokenizedStockEmbedProps {
  className?: string;
  /** Catalog identities of the stocks one card shows, in the post's order. */
  tokens: readonly TokenizedStockCatalogToken[];
}

/**
 * Reserves the card's height immediately, then defers both the chunk and the
 * `/stocks` fetch until the card is near the viewport — a post that is scrolled
 * past never costs a request, and one that scrolls in does not shift layout.
 */
const TokenizedStockEmbed = ({
  className,
  tokens
}: TokenizedStockEmbedProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    if (isNearViewport) {
      return;
    }

    const node = rootRef.current;

    if (!node || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isNearViewport]);

  const outline = <TokenizedStockCardSkeleton hasTabs={tokens.length > 1} />;

  return (
    <div className={className} ref={rootRef}>
      {isNearViewport ? (
        <Suspense fallback={outline}>
          <TokenizedStockCard tokens={tokens} />
        </Suspense>
      ) : (
        outline
      )}
    </div>
  );
};

export default TokenizedStockEmbed;
