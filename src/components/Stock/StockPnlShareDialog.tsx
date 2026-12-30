import { useCallback, useState } from "react";
import ShareImageDialog from "@/components/Shared/ShareImage/ShareImageDialog";
import Toggle from "@/components/Shared/UI/Toggle";
import type { StockPnlCardData } from "@/helpers/tokenizedStockTrade/pnlShareCard";
import { useLocale } from "@/hooks/useLocale";
import { useStockPrivacyStore } from "@/store/persisted/useStockPrivacyStore";

interface StockPnlShareDialogProps {
  /** Null `percentOnly` when there is no return to show without amounts. */
  cards: {
    percentOnly: StockPnlCardData | null;
    withAmounts: StockPnlCardData;
  };
  onClose: () => void;
  open: boolean;
  /**
   * Text the Hey post starts with; the card image is attached to it. Without
   * amounts it must leave the dollar figures out, as the card does.
   */
  postTexts: { percentOnly: string; withAmounts: string };
}

/** The PnL card, with or without its dollar figures. */
const StockPnlShareDialog = ({
  cards,
  onClose,
  open,
  postTexts
}: StockPnlShareDialogProps) => {
  const { t } = useLocale();
  const { areAmountsHidden } = useStockPrivacyStore();
  // Off shares the result without the dollar figures, as trading apps allow.
  // Someone who keeps theirs hidden starts there, every time it opens.
  const [choice, setChoice] = useState<boolean | null>(null);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);

    if (open) {
      setChoice(null);
    }
  }

  const showAmounts = choice ?? !areAmountsHidden;
  const card =
    showAmounts || !cards.percentOnly ? cards.withAmounts : cards.percentOnly;
  const render = useCallback(
    () =>
      import("@/helpers/tokenizedStockTrade/pnlShareCard").then(
        ({ renderStockPnlShareCard }) => renderStockPnlShareCard(card)
      ),
    [card]
  );

  return (
    <ShareImageDialog
      aspectClassName="aspect-5/3"
      fileName="hey-stock-pnl.png"
      onClose={onClose}
      open={open}
      postText={
        card === cards.percentOnly
          ? postTexts.percentOnly
          : postTexts.withAmounts
      }
      render={render}
      title={t("stock.browse.pnlShareDialogTitle")}
    >
      {cards.percentOnly ? (
        <div className="flex min-h-11 items-center justify-between gap-3 text-sm text-text-secondary">
          <span aria-hidden>{t("stock.browse.pnlShowAmounts")}</span>
          <Toggle
            ariaLabel={t("stock.browse.pnlShowAmounts")}
            on={showAmounts}
            setOn={setChoice}
          />
        </div>
      ) : null}
    </ShareImageDialog>
  );
};

export default StockPnlShareDialog;
