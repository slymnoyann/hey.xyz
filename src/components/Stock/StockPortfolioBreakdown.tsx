import {
  ArrowDownTrayIcon,
  ChevronDownIcon,
  ClipboardDocumentIcon
} from "@heroicons/react/24/outline";
import type { Ref } from "react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import ShareAction from "@/components/Shared/ShareImage/ShareAction";
import XShareIcon from "@/components/Shared/ShareImage/XShareIcon";
import Modal from "@/components/Shared/UI/Modal";
import Segments from "@/components/Shared/UI/Segments";
import StockPortfolioRing, {
  StockSliceMark
} from "@/components/Stock/StockPortfolioRing";
import cn from "@/helpers/cn";
import copyElementAsPng, {
  renderElementToPngBlob
} from "@/helpers/copyElementAsPng";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { formatStockPercent } from "@/helpers/intl/formatStockPercent";
import { SHEET_WELL_CLASS } from "@/helpers/surfaceLayers";
import {
  collapseDonutSlicesForLabels,
  donutOthersColor,
  donutPercentTenths,
  type PortfolioDonutSlice
} from "@/helpers/tokenizedStockTrade/portfolioDonut";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import { formatTranslation } from "@/i18n/formatTranslation";

interface StockPortfolioBreakdownProps {
  /** Optional asset-class grouped slices (Stocks / Equity ETFs / Commodities / Treasuries / Crypto). */
  assetClassSlices?: PortfolioDonutSlice[];
  onClose: () => void;
  /** Gets the image of the view on screen, by stock or by asset class. */
  onShareOnHey: (image: Blob) => void;
  onShareOnX: () => void;
  open: boolean;
  slices: PortfolioDonutSlice[];
  /** Priced total, for the dollar column. The shared image never gets it. */
  totalValueUsd: number;
}

const downloadPicture = (picture: Blob): void => {
  const url = URL.createObjectURL(picture);
  const link = document.createElement("a");
  link.href = url;
  link.download = "hey-portfolio.png";
  link.click();
  URL.revokeObjectURL(url);
};

/**
 * The ring's wedges as a ranked list: a bar in the wedge's colour, scaled to
 * the largest row so the small ones can still be told apart.
 */
const StockPortfolioRanking = ({
  isShared = false,
  slices,
  totalValueUsd = 0
}: {
  /**
   * For the shared image: English like the post it goes with, and with the
   * "Others" row, which on screen is the button below the list.
   */
  isShared?: boolean;
  slices: PortfolioDonutSlice[];
  totalValueUsd?: number;
}) => {
  const { locale: appLocale, t } = useLocale();
  const locale = isShared ? "en" : appLocale;
  const { theme } = useTheme();
  const { foldedCount, items, largest } = useMemo(() => {
    const labeled = collapseDonutSlicesForLabels(
      slices,
      isShared ? "Others" : t("stock.portfolioOthers"),
      donutOthersColor(theme)
    );
    const tenths = donutPercentTenths(labeled.map((slice) => slice.fraction));
    const rows = labeled.map((slice, index) => ({
      ...slice,
      percent: formatStockPercent((tenths[index] ?? 0) / 10, locale, {
        digits: 1,
        minDigits: 0
      })
    }));
    const named = rows.filter((slice) => slice.symbol);

    const shown = isShared
      ? [...named, ...rows.filter((slice) => !slice.symbol)]
      : named;

    return {
      foldedCount: slices.length - named.length,
      items: shown,
      largest: Math.max(...shown.map((slice) => slice.fraction), 0)
    };
  }, [isShared, locale, slices, t, theme]);

  return (
    <ul className="min-w-0 flex-1 space-y-3">
      {items.map((slice) => (
        <li
          className="flex items-center gap-3"
          key={slice.symbol || slice.name}
        >
          <span className="flex w-7 shrink-0 justify-center">
            <StockSliceMark
              foldedCount={foldedCount}
              size={slice.symbol ? 26 : 20}
              slice={slice}
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium text-text-primary">
                {spokenCompanyName(slice.name)}
              </span>
              <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                {totalValueUsd > 0 ? (
                  <span className="stock-amount font-semibold text-text-primary">
                    {formatStockCurrency(
                      slice.fraction * totalValueUsd,
                      locale,
                      { maximumFractionDigits: 2, minimumFractionDigits: 2 }
                    )}
                  </span>
                ) : null}
                <span
                  className={cn(
                    totalValueUsd > 0
                      ? "min-w-11 text-right text-text-secondary text-xs"
                      : "font-semibold text-text-primary"
                  )}
                >
                  {slice.percent}
                </span>
              </span>
            </div>
            <div
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-fill-control"
              data-shot-pill=""
            >
              <div
                className="h-full min-w-1.5 rounded-full"
                data-shot-pill=""
                style={{
                  backgroundColor: slice.color,
                  width: `${Math.min(1, largest > 0 ? slice.fraction / largest : 0) * 100}%`
                }}
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
};

/** The image that is copied and shared: shares only, never a dollar figure. */
export const StockPortfolioChartShot = ({
  ref,
  slices
}: {
  ref?: Ref<HTMLDivElement>;
  slices: PortfolioDonutSlice[];
}) => {
  const { t } = useLocale();

  return (
    <div className="bg-surface-float-modal p-6" ref={ref}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <img
            alt={t("common.brandLogoAlt")}
            className="size-6 shrink-0"
            height={24}
            src="/logo-nav.png"
            width={24}
          />
          <p className="whitespace-nowrap font-semibold text-lg text-text-primary tracking-tight">
            Tokenized stocks on Base
          </p>
        </div>
        <p className="text-sm text-text-secondary">hey.xyz/stock</p>
      </div>
      <div className="mt-6 flex items-center gap-8">
        <div className="w-87.5 shrink-0">
          <StockPortfolioRing isShared size="lg" slices={slices} />
        </div>
        <StockPortfolioRanking isShared slices={slices} />
      </div>
    </div>
  );
};

/**
 * The chart folds every small holding into one "Others" slice so its labels
 * stay legible; for a wide portfolio that slice was over half the value with
 * no way to see what was in it. The list below the chart (never in the shared
 * image) opens it up.
 */
const StockPortfolioOthersList = ({
  slices
}: {
  slices: PortfolioDonutSlice[];
}) => {
  const { locale, t } = useLocale();
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const others = useMemo(() => {
    const labeled = new Set(
      collapseDonutSlicesForLabels(slices, "", donutOthersColor(theme))
        .filter((slice) => slice.symbol || slice.name)
        .map((slice) => `${slice.symbol}|${slice.name}`)
    );

    return [...slices]
      .filter((slice) => !labeled.has(`${slice.symbol}|${slice.name}`))
      .sort((left, right) => right.fraction - left.fraction);
  }, [slices, theme]);

  if (others.length === 0) {
    return null;
  }

  const othersPercent = formatStockPercent(
    others.reduce((sum, slice) => sum + slice.fraction, 0) * 100,
    locale,
    { digits: 1, minDigits: 0 }
  );

  return (
    <div className="mt-4">
      <button
        aria-expanded={isOpen}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-control border border-border-subtle bg-surface-raised px-3 py-2 font-medium text-sm text-text-primary transition-[background-color,transform] duration-150 ease-standard hover:bg-fill-control active:scale-[0.99] motion-reduce:active:scale-100",
          FOCUS_RING_CLASS
        )}
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span>
          {formatTranslation(t("stock.browse.othersList"), {
            count: formatLocaleNumber(others.length, {}, locale)
          })}
        </span>
        <span className="flex items-center gap-1 text-text-secondary tabular-nums">
          {othersPercent}
          <ChevronDownIcon
            aria-hidden
            className={cn(
              "size-icon-sm transition-transform duration-150 ease-standard",
              isOpen && "rotate-180"
            )}
          />
        </span>
      </button>
      {isOpen ? (
        <ul
          className={cn(
            SHEET_WELL_CLASS,
            "mt-1.5 max-h-64 divide-y divide-border-subtle overflow-y-auto overscroll-contain rounded-control border border-border-subtle"
          )}
        >
          {others.map((slice) => (
            <li
              className="flex items-center gap-2 px-3 py-2 text-sm"
              key={`other-${slice.symbol}-${slice.name}`}
            >
              <StockSliceMark size={18} slice={slice} />
              <span className="min-w-0 flex-1 truncate text-text-primary">
                {spokenCompanyName(slice.name)}
              </span>
              <span className="shrink-0 text-text-secondary text-xs">
                {slice.symbol}
              </span>
              <span className="w-14 shrink-0 text-right text-text-primary tabular-nums">
                {formatStockPercent(slice.fraction * 100, locale, {
                  minDigits: 0
                })}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};

const StockPortfolioBreakdown = ({
  assetClassSlices,
  onClose,
  onShareOnHey,
  onShareOnX,
  open,
  slices,
  totalValueUsd
}: StockPortfolioBreakdownProps) => {
  const { t } = useLocale();
  const shotRef = useRef<HTMLDivElement>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [mode, setMode] = useState<"assetClass" | "stock">("stock");
  const canToggleAssetClass = (assetClassSlices?.length ?? 0) >= 2;
  const activeSlices =
    canToggleAssetClass && mode === "assetClass" && assetClassSlices
      ? assetClassSlices
      : slices;

  const handleCopyImage = async () => {
    const shot = shotRef.current;

    if (!shot || isBusy) {
      return;
    }

    setIsBusy(true);

    try {
      await copyElementAsPng(shot);
      toast.success(t("stock.portfolioImageCopied"));
    } catch {
      toast.error(t("common.clipboardUnavailable"));
    } finally {
      setIsBusy(false);
    }
  };

  const withPicture = async (use: (picture: Blob) => void) => {
    const shot = shotRef.current;

    if (!shot || isBusy) {
      return;
    }

    setIsBusy(true);

    try {
      // Drawn before the window closes: closing takes the source element away.
      use(await renderElementToPngBlob(shot));
    } catch {
      toast.error(t("shared.post.attachmentsPrepareFailed"));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      show={open}
      size="md"
      title={t("stock.portfolioBreakdownTitle")}
    >
      <div className="px-4 pt-4 pb-4 sm:px-5">
        {canToggleAssetClass ? (
          <Segments
            active={mode}
            ariaLabel={t("stock.portfolioBreakdownTitle")}
            className="mb-3"
            onSelect={setMode}
            options={[
              { key: "stock", label: t("stock.browse.breakdownByStock") },
              {
                key: "assetClass",
                label: t("stock.browse.breakdownByAssetClass")
              }
            ]}
          />
        ) : null}
        <div className="flex flex-col items-center gap-5 py-2 sm:flex-row sm:gap-7">
          <div className="w-full sm:hidden">
            <StockPortfolioRing size="md" slices={activeSlices} />
          </div>
          <div className="hidden w-87.5 shrink-0 sm:block">
            <StockPortfolioRing size="lg" slices={activeSlices} />
          </div>
          <div className="flex w-full min-w-0 flex-1">
            <StockPortfolioRanking
              slices={activeSlices}
              totalValueUsd={totalValueUsd}
            />
          </div>
        </div>
        <div
          aria-hidden
          className="pointer-events-none fixed top-0 -left-[10000px]"
          style={{ width: 800 }}
        >
          <StockPortfolioChartShot ref={shotRef} slices={activeSlices} />
        </div>
        <StockPortfolioOthersList slices={activeSlices} />
        <div className="mt-5 flex items-start gap-1">
          <ShareAction
            isDisabled={isBusy}
            isPrimary
            label={t("stock.shareOnHey")}
            onClick={() => void withPicture(onShareOnHey)}
          >
            <img
              alt=""
              className="size-5"
              height={20}
              src="/logo-nav.png"
              width={20}
            />
          </ShareAction>
          <ShareAction label={t("stock.shareOnX")} onClick={onShareOnX}>
            <XShareIcon />
          </ShareAction>
          <ShareAction
            isDisabled={isBusy}
            label={t("stock.portfolioCopyImage")}
            onClick={() => void handleCopyImage()}
          >
            <ClipboardDocumentIcon aria-hidden className="size-icon-lg" />
          </ShareAction>
          <ShareAction
            isDisabled={isBusy}
            label={t("stock.browse.pnlDownload")}
            onClick={() => void withPicture(downloadPicture)}
          >
            <ArrowDownTrayIcon aria-hidden className="size-icon-lg" />
          </ShareAction>
        </div>
      </div>
    </Modal>
  );
};

export default StockPortfolioBreakdown;
