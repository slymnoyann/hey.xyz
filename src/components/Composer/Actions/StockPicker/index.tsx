import { ArrowTrendingUpIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import {
  composerToolbarActionActiveClassName,
  composerToolbarActionClassName
} from "@/components/Composer/composerToolbarStyles";
import { useEditorContext } from "@/components/Composer/Editor/EditorHandle";
import { useComposerContext } from "@/components/Composer/useComposerContext";
import Modal from "@/components/Shared/UI/Modal";
import Tooltip from "@/components/Shared/UI/Tooltip";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { persistStockResolution } from "@/helpers/tokenizedStockIndexCache";
import {
  formatStockSymbol,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";
import { useLocale } from "@/hooks/useLocale";
import { usePrefetchTokenizedStockPickerCatalog } from "@/hooks/useTokenizedStock";
import StockList from "./StockList";

const CASHTAG_PATTERN = /\$(?:[A-Za-z][A-Za-z0-9._-]{0,14})/;

interface StockPickerProps {
  autoOpen?: boolean;
  onAutoOpenHandled?: () => void;
}

const StockPicker = ({
  autoOpen = false,
  onAutoOpenHandled
}: StockPickerProps) => {
  const { t } = useLocale();
  const editor = useEditorContext();
  const { state } = useComposerContext();
  const prefetchPickerCatalog = usePrefetchTokenizedStockPickerCatalog();
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (!autoOpen) {
      return;
    }

    onAutoOpenHandled?.();
    prefetchPickerCatalog();
    setShowModal(true);
  }, [autoOpen, onAutoOpenHandled, prefetchPickerCatalog]);

  const hasCashtag = CASHTAG_PATTERN.test(state.postContent);

  /**
   * Inserts the cashtag at the user's active caret position via `insertText`
   * instead of replacing the entire document at the end.
   */
  const handleSelectStock = (token: TokenizedStockCatalogToken) => {
    const cashtag = formatStockSymbol(token.symbol);
    // The card under the text need not ask the server what was just picked.
    persistStockResolution({
      asked: [token.symbol.toUpperCase()],
      tokens: [token]
    });
    const markdown = editor?.getMarkdown() ?? "";

    if (markdown.includes(cashtag)) {
      editor?.focusEnd();
      setShowModal(false);
      return;
    }

    const needsLeadingSpace = markdown.length > 0 && !/\s$/.test(markdown);
    editor?.insertText(`${needsLeadingSpace ? " " : ""}${cashtag} `);
    setShowModal(false);
  };

  return (
    <>
      <Tooltip
        content={t("home.composer.stockPicker.toolbar")}
        placement="top"
        withDelay
      >
        <button
          aria-expanded={showModal}
          aria-haspopup="dialog"
          aria-label={t("home.composer.stockPicker.toolbar")}
          aria-pressed={hasCashtag}
          className={cn(
            composerToolbarActionClassName,
            (hasCashtag || showModal) && composerToolbarActionActiveClassName
          )}
          onClick={() => {
            hapticSelection();
            prefetchPickerCatalog();
            setShowModal(true);
          }}
          onFocus={prefetchPickerCatalog}
          onPointerEnter={prefetchPickerCatalog}
          type="button"
        >
          <ArrowTrendingUpIcon className="size-icon-lg" />
        </button>
      </Tooltip>
      <Modal
        onClose={() => setShowModal(false)}
        show={showModal}
        title={t("home.composer.stockPicker.title")}
      >
        <StockList onSelect={handleSelectStock} />
      </Modal>
    </>
  );
};

export default StockPicker;
