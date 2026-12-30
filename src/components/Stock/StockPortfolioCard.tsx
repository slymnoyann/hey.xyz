import { Menu, MenuButton, MenuItem } from "@headlessui/react";
import {
  ArrowTrendingUpIcon,
  ArrowUpOnSquareIcon,
  DocumentTextIcon,
  InformationCircleIcon
} from "@heroicons/react/24/outline";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import XShareIcon from "@/components/Shared/ShareImage/XShareIcon";
import RollingNumber from "@/components/Shared/UI/RollingNumber";
import { Caption } from "@/components/Shared/UI/Typography";
import StockNetOfLoan from "@/components/Stock/Loan/StockNetOfLoan";
import StockAmountsToggle from "@/components/Stock/StockAmountsToggle";
import { StockPortfolioPnlLine } from "@/components/Stock/StockPnl";
import StockPortfolioBreakdown, {
  StockPortfolioChartShot
} from "@/components/Stock/StockPortfolioBreakdown";
import StockPortfolioRing from "@/components/Stock/StockPortfolioRing";
import StockTradeHistoryDialog from "@/components/Stock/StockTradeHistoryDialog";
import cn from "@/helpers/cn";
import { renderElementToPngBlob } from "@/helpers/copyElementAsPng";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { encodeURIComponentSafe } from "@/helpers/sanitizeUnpairedSurrogates";
import {
  SURFACE_CARD_CLASS,
  SURFACE_FLOAT_DROPDOWN_CLASS
} from "@/helpers/surfaceLayers";
import {
  getStockEtfMeta,
  type StockEtfCategory
} from "@/helpers/tokenizedStockEtf";
import { formatStockSymbol } from "@/helpers/tokenizedStocks";
import { paintBrandColors } from "@/helpers/tokenizedStockTrade/brandDonutColors";
import {
  stockHoldingAmountToNumber,
  summarizePortfolioDayChange,
  summarizePortfolioHoldings
} from "@/helpers/tokenizedStockTrade/holdings";
import {
  buildPortfolioDonutSlices,
  donutOthersColor
} from "@/helpers/tokenizedStockTrade/portfolioDonut";
import { buildPortfolio7dCurve } from "@/helpers/tokenizedStockTrade/portfolioHistory";
import { buildStockPortfolioShareText } from "@/helpers/tokenizedStockTrade/portfolioShare";
import useComposerIsEmpty from "@/hooks/useComposerIsEmpty";
import { useLocale } from "@/hooks/useLocale";
import type { StockHoldingRow } from "@/hooks/useStockHoldings";
import { useTheme } from "@/hooks/useTheme";
import useUploadAttachments from "@/hooks/useUploadAttachments";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface StockPortfolioCardProps {
  holdings: StockHoldingRow[];
}

/**
 * Off-screen share graphic width. The header preview scales that same frame.
 */
const CHART_SOURCE_WIDTH = 800;

/** Cut from the results strip beside them: same corner, edge, fill and height. */
const CARD_BUTTON_CLASS =
  "relative flex @md:size-12.5 size-10 items-center justify-center rounded-well border border-border-subtle bg-surface-inset text-text-secondary outline-hidden transition-[background-color,color,transform] duration-150 ease-standard before:absolute before:-inset-1 before:content-[''] hover:bg-fill-control hover:text-text-primary focus-visible:bg-fill-control focus-visible:text-text-primary active:scale-95 motion-reduce:active:scale-100";

const shareMenuItemClassName = ({ focus }: { focus: boolean }) =>
  cn(
    { "dropdown-active": focus },
    "m-2 flex cursor-pointer items-center space-x-2 rounded-control px-4 py-1.5 text-sm"
  );

/**
 * Portfolio hero for held tokenized stocks: mark value, the ring with
 * each holding's share, and the period results.
 */
const StockPortfolioCard = ({ holdings }: StockPortfolioCardProps) => {
  const { locale, t } = useLocale();
  const { theme } = useTheme();
  const { currentAccount } = useAccountStore();
  const { openComposeModal } = useNewPostModalStore();
  const { setPostContent } = usePostStore();
  const isComposerEmpty = useComposerIsEmpty();
  const { handleUploadAttachments } = useUploadAttachments();
  const shareChartRef = useRef<HTMLDivElement>(null);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [isPnlShareOpen, setIsPnlShareOpen] = useState(false);
  const [isUnpricedHintOpen, setIsUnpricedHintOpen] = useState(false);

  const summary = useMemo(
    () => summarizePortfolioHoldings(holdings),
    [holdings]
  );
  const heldCount = summary.rows.length;
  const dayChange = useMemo(
    () => summarizePortfolioDayChange(holdings),
    [holdings]
  );
  const curve7d = useMemo(() => buildPortfolio7dCurve(holdings), [holdings]);

  const donutSlices = useMemo(() => {
    const isDark = theme === "dark";

    return paintBrandColors(
      buildPortfolioDonutSlices(
        summary.rows.map(({ holding, valueUsd }) => ({
          amount: stockHoldingAmountToNumber(holding),
          iconUrl: holding.token.iconUrl,
          name: holding.token.name,
          symbol: formatStockSymbol(holding.token.symbol),
          valueUsd
        })),
        summary.totalValueUsd,
        isDark
      ),
      donutOthersColor(theme),
      isDark
    );
  }, [summary.rows, summary.totalValueUsd, theme]);

  const assetClassSlices = useMemo(() => {
    const totals = new Map<string, { name: string; valueUsd: number }>();
    const classLabel = (category: StockEtfCategory | "stocks"): string => {
      switch (category) {
        case "equities":
          // Bare, "Equities" sat beside "Stocks" as if it were the same thing.
          return `${t("stock.browse.etfCategoryEquities")} ETF`;
        case "commodities":
          return t("stock.browse.etfCategoryCommodities");
        case "treasuries":
          return t("stock.browse.etfCategoryTreasuries");
        case "crypto":
          return t("stock.browse.etfCategoryCrypto");
        default:
          return t("stock.browse.assetClassStocks");
      }
    };

    for (const { holding, valueUsd } of summary.rows) {
      if (valueUsd === null || valueUsd <= 0) {
        continue;
      }
      const etfMeta = getStockEtfMeta(holding.token);
      const key = etfMeta ? etfMeta.category : "stocks";
      const existing = totals.get(key);
      if (existing) {
        existing.valueUsd += valueUsd;
      } else {
        totals.set(key, { name: classLabel(key), valueUsd });
      }
    }

    return buildPortfolioDonutSlices(
      [...totals.entries()].map(([key, entry]) => ({
        amount: 1,
        iconUrl: null,
        name: entry.name,
        symbol: key.toUpperCase(),
        valueUsd: entry.valueUsd
      })),
      summary.totalValueUsd,
      theme === "dark"
    );
  }, [summary.rows, summary.totalValueUsd, t, theme]);

  const shareHoldings = useMemo(
    () =>
      summary.rows.map(({ holding }) => ({
        balance: holding.balance,
        decimals: holding.decimals,
        name: holding.token.name,
        price: holding.price
      })),
    [summary.rows]
  );

  const shareText = useMemo(
    () => buildStockPortfolioShareText(shareHoldings),
    [shareHoldings]
  );

  /**
   * Same guard as the trade receipt: only overwrite an empty composer so a
   * mid-draft is never lost for a share. The composer always opens either way.
   */
  const handleShare = async (readyImage?: Blob) => {
    if (!isComposerEmpty) {
      openComposeModal();
      return;
    }

    setPostContent(shareText);
    openComposeModal();

    const shot = shareChartRef.current;

    if (!readyImage && (!shot || donutSlices.length === 0)) {
      return;
    }

    try {
      const blob =
        readyImage ?? (await renderElementToPngBlob(shot as HTMLDivElement));
      const file = new File([blob], "hey-portfolio.png", {
        type: "image/png"
      });
      const transfer = new DataTransfer();
      transfer.items.add(file);
      await handleUploadAttachments(transfer.files);
    } catch {
      toast.error(t("shared.post.attachmentsPrepareFailed"));
    }
  };

  const handleShareOnX = () => {
    const text = buildStockPortfolioShareText(shareHoldings);
    const href = `https://x.com/intent/tweet?text=${encodeURIComponentSafe(text)}`;
    window.open(href, "_blank", "noopener,noreferrer");
  };

  if (heldCount === 0) {
    return null;
  }

  const totalValueLabel = formatStockCurrency(summary.totalValueUsd, locale, {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2
  });
  /**
   * The total covers priced rows only, so when a holding cannot be priced the
   * figure is incomplete and has to say so — otherwise it just looks wrong.
   */
  const unpricedLabel =
    summary.unpricedCount > 0
      ? formatTranslation(t("stock.portfolioUnpriced"), {
          count: formatLocaleNumber(summary.unpricedCount, {}, locale)
        })
      : null;

  return (
    <section
      aria-label={t("stock.portfolioAria")}
      className={cn(SURFACE_CARD_CLASS, "@container relative p-4 sm:p-5")}
    >
      {/*
        The figures and the chart sit side by side only where the card is wide
        enough: on a phone the chart left the figures ~140px, and every label
        and button in them broke over two or three lines.
      */}
      <div className="flex @md:flex-row flex-col @md:items-center @md:justify-between gap-4">
        <div className="min-w-0 flex-1">
          <span className="flex items-center gap-1">
            <Caption className="font-semibold tracking-wide">
              {t("stock.portfolioValue")}
            </Caption>
            <StockAmountsToggle />
          </span>
          <p className="mt-1.5 font-bold text-4xl text-text-primary tracking-tight sm:text-5xl">
            <span className="stock-amount">
              <RollingNumber text={totalValueLabel} />
            </span>
          </p>
          <StockNetOfLoan totalUsd={summary.totalValueUsd} />
          {/*
            No position count here: the "Pozisyonlarım" tab below already
            carries it. Only the unpriced note stays, when there is one.
          */}
          {unpricedLabel ? (
            <p className="mt-1.5 text-text-tertiary text-xs">
              {/* A count with no reason read as a bug; tap to see why. */}
              <button
                aria-expanded={isUnpricedHintOpen}
                className={cn(
                  "inline-flex items-center gap-0.5 whitespace-nowrap rounded underline decoration-dotted underline-offset-2 transition-colors duration-150 ease-standard hover:text-text-secondary",
                  FOCUS_RING_CLASS
                )}
                onClick={() => setIsUnpricedHintOpen((open) => !open)}
                type="button"
              >
                {unpricedLabel}
                <InformationCircleIcon
                  aria-hidden
                  className="size-icon-xs shrink-0"
                />
              </button>
            </p>
          ) : null}
          {unpricedLabel && isUnpricedHintOpen ? (
            <p className="mt-1.5 max-w-sm text-text-secondary text-xs">
              {t("stock.browse.unpricedHint")}
            </p>
          ) : null}
        </div>
        {donutSlices.length > 0 ? (
          <div className="@md:w-54 w-full shrink-0">
            <StockPortfolioRing
              onOpen={() => setIsBreakdownOpen(true)}
              slices={donutSlices}
            />
          </div>
        ) : null}
      </div>
      {/*
        The results take the row and the buttons sit at its end; a phone has no
        width for both, so there the buttons move up beside the total.
      */}
      <div className="mt-4 flex min-w-0 items-start gap-2">
        <StockPortfolioPnlLine
          curve7d={curve7d}
          dayChange={dayChange}
          holdings={holdings}
          isShareOpen={isPnlShareOpen}
          onShareOpenChange={setIsPnlShareOpen}
        />
        <div className="@md:static absolute top-4 right-4 ml-auto flex shrink-0 items-center gap-2">
          <button
            aria-label={t("stock.browse.ledgerTitle")}
            className={cn(CARD_BUTTON_CLASS, FOCUS_RING_CLASS)}
            onClick={() => setIsLedgerOpen(true)}
            title={t("stock.browse.ledgerTitle")}
            type="button"
          >
            <DocumentTextIcon aria-hidden className="size-icon-md" />
          </button>
          <Menu as="div" className="relative shrink-0">
            {({ close, open }) => (
              <>
                <MenuButton
                  aria-label={t("stock.sharePortfolio")}
                  className={CARD_BUTTON_CLASS}
                >
                  <ArrowUpOnSquareIcon aria-hidden className="size-icon-md" />
                </MenuButton>
                <OverflowMenuItems
                  anchor="bottom end"
                  close={close}
                  dropdownClassName={cn(
                    "z-anchored mt-2 w-max origin-top-right rounded-control border border-border-default focus:outline-hidden",
                    SURFACE_FLOAT_DROPDOWN_CLASS
                  )}
                  open={open}
                  origin="top-right"
                  staticItems={false}
                >
                  <MenuItem
                    as="button"
                    className={shareMenuItemClassName}
                    onClick={() => handleShare()}
                    type="button"
                  >
                    <img
                      alt=""
                      className="size-4 rounded-control"
                      height={16}
                      src="/logo-nav.png"
                      width={16}
                    />
                    <span>{t("stock.shareOnHey")}</span>
                  </MenuItem>
                  <MenuItem
                    as="button"
                    className={shareMenuItemClassName}
                    onClick={handleShareOnX}
                    type="button"
                  >
                    <XShareIcon />
                    <span>{t("stock.shareOnX")}</span>
                  </MenuItem>
                  <div
                    aria-hidden
                    className="my-1 border-border-default border-t"
                  />
                  <MenuItem
                    as="button"
                    className={shareMenuItemClassName}
                    onClick={() => setIsPnlShareOpen(true)}
                    type="button"
                  >
                    <ArrowTrendingUpIcon
                      aria-hidden
                      className="size-icon-sm shrink-0"
                    />
                    <span>{t("stock.browse.pnlShare")}</span>
                  </MenuItem>
                </OverflowMenuItems>
              </>
            )}
          </Menu>
        </div>
      </div>
      <div
        aria-hidden
        className="pointer-events-none fixed top-0 -left-[10000px]"
        style={{ width: CHART_SOURCE_WIDTH }}
      >
        <StockPortfolioChartShot ref={shareChartRef} slices={donutSlices} />
      </div>
      <StockPortfolioBreakdown
        assetClassSlices={assetClassSlices}
        onClose={() => setIsBreakdownOpen(false)}
        onShareOnHey={(image) => {
          setIsBreakdownOpen(false);
          void handleShare(image);
        }}
        onShareOnX={handleShareOnX}
        open={isBreakdownOpen}
        slices={donutSlices}
        totalValueUsd={summary.totalValueUsd}
      />
      <StockTradeHistoryDialog
        holdings={holdings}
        onClose={() => setIsLedgerOpen(false)}
        open={isLedgerOpen}
        owner={currentAccount?.owner ?? null}
      />
    </section>
  );
};

export default StockPortfolioCard;
