import TokenizedStockPostEmbed from "@/components/Shared/TokenizedStock/TokenizedStockPostEmbed";
import { holdTypedCashtag } from "@/helpers/resolveStockCashtag";
import useDebouncedValue from "@/hooks/useDebouncedValue";

/** After a pause this long the tag at the end counts as written. */
const TYPING_PAUSE_MS = 350;

/** The stock card under a post being written, as the post will show it. */
const ComposerStockPreview = ({ content }: { content: string }) => {
  const settled = useDebouncedValue(content, TYPING_PAUSE_MS);

  return (
    <TokenizedStockPostEmbed content={holdTypedCashtag(content, settled)} />
  );
};

export default ComposerStockPreview;
