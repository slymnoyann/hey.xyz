import TokenizedStockPostEmbed from "@/components/Shared/TokenizedStock/TokenizedStockPostEmbed";
import { resolveSearchTopicToken } from "@/helpers/extractHashtagsFromContent";

/**
 * The results are a full-width sheet on a phone and a card from `md` on.
 * serverViewPage.inc.php (heySvTopic) leaves the same room.
 */
const PLACE_CLASS = "px-3.5 py-3.5 md:px-0 md:pt-2 md:pb-0";

/**
 * Above the search results when the whole query is a single tag. It is looked up
 * like a cashtag in a post: that one symbol, and remembered. The market's whole
 * catalog used to be fetched for it, and the card came after the results.
 */
const TokenizedStockSearchCard = ({ query }: { query: string }) => {
  const token = resolveSearchTopicToken(query);

  if (!token) {
    return null;
  }

  // As typed where it is a cashtag: "$NVDAc" is surely a stock, "$nvda" is asked.
  const typed = query.trim();

  return (
    <TokenizedStockPostEmbed
      className={PLACE_CLASS}
      content={typed.startsWith("$") ? typed : `$${token}`}
    />
  );
};

export default TokenizedStockSearchCard;
