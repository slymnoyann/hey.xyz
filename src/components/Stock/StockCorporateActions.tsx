import { ArrowTopRightOnSquareIcon } from "@heroicons/react/24/outline";
import { useState } from "react";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { formatStockCalendarDate } from "@/helpers/intl/formatStockDateTime";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import {
  buildStockCorporateActionTxUrl,
  latestAppliedStockCorporateAction,
  type StockCorporateAction,
  stockCorporateActionDate,
  stockCorporateActionShareGrowth,
  stockCorporateActionSharesGained
} from "@/helpers/tokenizedStockCorporateActions";
import type { TokenizedStockCatalogToken } from "@/helpers/tokenizedStocks";
import { stockHoldingShareCount } from "@/helpers/tokenizedStockTrade/holdings";
import { useLocale } from "@/hooks/useLocale";
import useStockCorporateActions from "@/hooks/useStockCorporateActions";
import useStockPosition from "@/hooks/useStockPosition";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const COLLAPSED_ROW_COUNT = 4;
/** A holder hears about the last action for about a month after it applied. */
const HOLDER_NOTICE_WINDOW_MS = 45 * 24 * 60 * 60 * 1000;

type Translate = ReturnType<typeof useLocale>["t"];
type LocaleTag = ReturnType<typeof useLocale>["locale"];

const formatRatio = (value: number, locale: LocaleTag) =>
  formatLocaleNumber(value, { maximumFractionDigits: 4 }, locale);

const actionTitle = (
  action: StockCorporateAction,
  t: Translate,
  locale: LocaleTag
) => {
  if (action.type === "dividend") {
    return t("stock.actions.dividend");
  }

  if (
    action.type === "split" &&
    action.splitNumerator !== null &&
    action.splitDenominator !== null
  ) {
    return formatTranslation(
      t(
        action.splitNumerator >= action.splitDenominator
          ? "stock.actions.split"
          : "stock.actions.reverseSplit"
      ),
      {
        from: formatRatio(action.splitDenominator, locale),
        to: formatRatio(action.splitNumerator, locale)
      }
    );
  }

  return action.description || t("stock.actions.other");
};

/** The date line: ex-date and payment for an upcoming dividend, else when it applied. */
const actionDateLine = (
  action: StockCorporateAction,
  t: Translate,
  locale: LocaleTag
): string | null => {
  if (action.status === "announced") {
    const parts = [
      action.exDate
        ? formatTranslation(t("stock.actions.exDate"), {
            date: formatStockCalendarDate(action.exDate, locale)
          })
        : null,
      action.paymentDate
        ? formatTranslation(t("stock.actions.paymentDate"), {
            date: formatStockCalendarDate(action.paymentDate, locale)
          })
        : null,
      !action.exDate && !action.paymentDate && action.effectiveDate
        ? formatTranslation(t("stock.actions.effectiveDate"), {
            date: formatStockCalendarDate(action.effectiveDate, locale)
          })
        : null
    ].filter(Boolean);

    if (parts.length > 0) {
      return parts.join(" · ");
    }
  }

  const date = stockCorporateActionDate(action);
  return date ? formatStockCalendarDate(date, locale) : null;
};

/** The figure on the right: rate per share for a dividend, share growth once applied. */
const ActionFigures = ({ action }: { action: StockCorporateAction }) => {
  const { locale, t } = useLocale();
  const growth = stockCorporateActionShareGrowth(action);
  const perShare =
    action.dividendPerShare === null
      ? null
      : formatTranslation(t("stock.actions.perShare"), {
          value: formatStockCurrency(action.dividendPerShare, locale, {
            maximumFractionDigits: 4,
            minimumFractionDigits: 2
          })
        });
  const growthLabel =
    action.type === "dividend" && growth !== null && growth > 0
      ? formatTranslation(t("stock.actions.shareGrowth"), {
          value: formatLocaleNumber(
            growth,
            {
              maximumFractionDigits: 3,
              minimumFractionDigits: 2,
              signDisplay: "always",
              style: "percent"
            },
            locale
          )
        })
      : null;

  if (!perShare && !growthLabel) {
    return null;
  }

  return (
    <span className="shrink-0 space-y-0.5 text-right tabular-nums">
      {perShare ? (
        <span className="block font-medium text-text-primary">{perShare}</span>
      ) : null}
      {growthLabel ? (
        <span className="block text-success-text text-xs">{growthLabel}</span>
      ) : null}
    </span>
  );
};

const ActionRow = ({ action }: { action: StockCorporateAction }) => {
  const { locale, t } = useLocale();
  const txUrl = buildStockCorporateActionTxUrl(action);
  const dateLine = actionDateLine(action, t, locale);
  const isUpcoming = action.status === "announced";

  return (
    <li className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <span className="min-w-0 space-y-0.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-text-primary">
            {actionTitle(action, t, locale)}
          </span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 font-medium text-xs",
              isUpcoming
                ? "bg-brand-500/10 text-text-primary"
                : "bg-fill-control text-text-secondary"
            )}
          >
            {t(
              isUpcoming ? "stock.actions.announced" : "stock.actions.applied"
            )}
          </span>
        </span>
        {dateLine || txUrl ? (
          <span className="flex flex-wrap items-center gap-x-2 text-text-secondary text-xs tabular-nums">
            {dateLine ? <span>{dateLine}</span> : null}
            {txUrl ? (
              <a
                aria-label={t("stock.actions.txAria")}
                className={cn(
                  "relative inline-flex items-center gap-0.5 before:absolute before:-inset-1 before:content-[''] hover:underline",
                  FOCUS_RING_CLASS
                )}
                href={txUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                BaseScan
                <ArrowTopRightOnSquareIcon
                  aria-hidden
                  className="size-icon-2xs"
                />
              </a>
            ) : null}
          </span>
        ) : null}
      </span>
      <ActionFigures action={action} />
    </li>
  );
};

/** "The last dividend added 0.0015 shares to your position." */
const HolderNotice = ({
  action,
  token
}: {
  action: StockCorporateAction;
  token: TokenizedStockCatalogToken;
}) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const position = useStockPosition(currentAccount?.owner, token);
  const appliedAtMs = action.appliedAt
    ? Date.parse(action.appliedAt)
    : Number.NaN;

  if (
    !position ||
    position.balance <= 0n ||
    !Number.isFinite(appliedAtMs) ||
    Date.now() - appliedAtMs > HOLDER_NOTICE_WINDOW_MS
  ) {
    return null;
  }

  const gained = stockCorporateActionSharesGained(
    action,
    stockHoldingShareCount(position, token.multiplier)
  );

  if (gained === null) {
    return null;
  }

  return (
    <p className="rounded-control bg-success-500/10 px-3 py-2 text-sm text-text-primary">
      {formatTranslation(
        t(
          action.type === "split"
            ? "stock.actions.holderGainSplit"
            : "stock.actions.holderGainDividend"
        ),
        {
          amount: formatLocaleNumber(
            gained,
            { maximumFractionDigits: gained < 1 ? 6 : 4 },
            locale
          )
        }
      )}
    </p>
  );
};

/** Dividends and splits for one stock. Hidden until there is something to show. */
const StockCorporateActions = ({
  token
}: {
  token: TokenizedStockCatalogToken;
}) => {
  const { t } = useLocale();
  const { data: actions } = useStockCorporateActions(token.symbol);
  const [expanded, setExpanded] = useState(false);

  if (!actions || actions.length === 0) {
    return null;
  }

  const latestApplied = latestAppliedStockCorporateAction(actions);
  const visible = expanded ? actions : actions.slice(0, COLLAPSED_ROW_COUNT);
  const hasMore = actions.length > COLLAPSED_ROW_COUNT;

  return (
    <section
      aria-labelledby="stock-corporate-actions-title"
      className={cn(SURFACE_CARD_CLASS, "space-y-3 p-4 sm:p-5")}
    >
      <h2
        className="font-bold text-lg text-text-primary tracking-tight"
        id="stock-corporate-actions-title"
      >
        {t("stock.actions.title")}
      </h2>
      {latestApplied ? (
        <HolderNotice action={latestApplied} token={token} />
      ) : null}
      <ul className="divide-y divide-border-subtle text-sm">
        {visible.map((action) => (
          <ActionRow action={action} key={action.id} />
        ))}
      </ul>
      {hasMore ? (
        <button
          aria-expanded={expanded}
          className={cn(
            "relative font-medium text-sm text-text-secondary transition-colors duration-150 ease-standard before:absolute before:-inset-1 before:content-[''] hover:text-text-primary",
            FOCUS_RING_CLASS
          )}
          onClick={() => setExpanded((value) => !value)}
          type="button"
        >
          {t(expanded ? "stock.actions.showLess" : "stock.actions.showAll")}
        </button>
      ) : null}
      {actions.some((action) => action.type === "dividend") ? (
        <p className="text-text-secondary text-xs">{t("stock.actions.note")}</p>
      ) : null}
    </section>
  );
};

export default StockCorporateActions;
