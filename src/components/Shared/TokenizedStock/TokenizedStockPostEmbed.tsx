import { useEffect, useMemo, useState } from "react";
import TokenizedStockEmbed from "@/components/Shared/TokenizedStock";
import TokenizedStockCardSkeleton from "@/components/Shared/TokenizedStock/TokenizedStockCardSkeleton";
import { Regex } from "@/data/regex";
import {
  countWrittenStockTokens,
  findContentCashtags,
  findStockCashtags
} from "@/helpers/resolveStockCashtag";
import { buildTokenizedStockSymbolIndex } from "@/helpers/tokenizedStocks";
import { useTokenizedStockSymbols } from "@/hooks/useTokenizedStock";

/** Non-global clone: `Regex.cashtag.test` would mutate the shared `lastIndex`. */
const CASHTAG_PRESENCE_PATTERN = new RegExp(Regex.cashtag.source);

/**
 * A card is lazy (`TokenizedStock/TokenizedStockCard`), so on a first visit the
 * detail chunk would only start once the card scrolled near the viewport — one
 * round trip after another before the chart could draw. Warming the chunk as
 * soon as the cashtag resolves overlaps it with the symbols response, whose
 * bundled default-range detail has already seeded the chart's query cache.
 */
const preloadCardChunk = () => {
  void import("@/components/Shared/TokenizedStock/TokenizedStockCard");
};

interface TokenizedStockPostEmbedResolverProps {
  className?: string;
  content: string;
}

const TokenizedStockPostEmbedResolver = ({
  className,
  content
}: TokenizedStockPostEmbedResolverProps) => {
  const cashtags = useMemo(() => findContentCashtags(content), [content]);
  const { data: matchedTokens, isPending } = useTokenizedStockSymbols(cashtags);
  const written = useMemo(() => countWrittenStockTokens(content), [content]);

  /**
   * Built from the rows the server confirmed, so `findStockCashtags` keeps
   * owning the ordering, alias, and duplicate rules — only the source of truth
   * changed from the whole market to this post's cashtags.
   */
  const symbols = useMemo(
    () =>
      buildTokenizedStockSymbolIndex(
        matchedTokens ? { ranges: [], tokens: matchedTokens } : null
      ),
    [matchedTokens]
  );
  const tokens = useMemo(
    () => findStockCashtags(content, symbols),
    [content, symbols]
  );

  useEffect(() => {
    if (tokens.length === 0) {
      return;
    }

    preloadCardChunk();
  }, [tokens]);

  // Surely about stocks, only not confirmed yet: the card's place is held, or
  // the post would grow by a whole card under the reader's thumb. One known
  // stock out of several waits too, since the row to pick from comes on top.
  const isWaiting =
    isPending && written > 0 && tokens.length < Math.min(written, 2);
  // A card once there stays: naming a second stock while writing a post must
  // not turn the first one grey again.
  const [hasShownCard, setHasShownCard] = useState(false);

  if (!hasShownCard && !isWaiting && tokens.length > 0) {
    setHasShownCard(true);
  }

  if (isWaiting && !hasShownCard) {
    return (
      <div className={className}>
        <TokenizedStockCardSkeleton hasTabs={written > 1} />
      </div>
    );
  }

  return tokens.length > 0 ? (
    <TokenizedStockEmbed className={className} tokens={tokens} />
  ) : null;
};

interface TokenizedStockPostEmbedProps {
  className?: string;
  content: string;
}

/**
 * One card for the tokenized stocks a post names, with a row to pick from once
 * there are two or more. The cheap text gate lives outside the resolver so
 * posts without a cashtag (most of them) never mount the query hooks at all.
 */
const TokenizedStockPostEmbed = ({
  className,
  content
}: TokenizedStockPostEmbedProps) => {
  if (!content || !CASHTAG_PRESENCE_PATTERN.test(content)) {
    return null;
  }

  return (
    <TokenizedStockPostEmbedResolver className={className} content={content} />
  );
};

export default TokenizedStockPostEmbed;
