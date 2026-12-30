import {
  ArrowTopRightOnSquareIcon,
  BanknotesIcon,
  ChevronDownIcon
} from "@heroicons/react/24/outline";
import { memo, useId, useState } from "react";
import { Link } from "react-router";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import Spinner from "@/components/Shared/UI/Spinner";
import { earningsDayName } from "@/components/Wallet/earningsDayName";
import { usePaymentCount } from "@/components/Wallet/usePaymentCount";
import { BLOCK_EXPLORER_URL, NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import { formatClockTime } from "@/helpers/datetime/formatClockTime";
import { formatGhoFigure } from "@/helpers/formatGhoFigure";
import { isValidTxHash } from "@/helpers/getTransactionExplorerUrl";
import { hapticSelection } from "@/helpers/haptics";
import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import type { EarningsDay } from "@/helpers/walletActivity/earningsByDay";
import type { WalletEarningItem } from "@/helpers/walletActivity/types";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";

/** A busy day has a hundred payments of a few cents; the first say enough. */
const FIRST_PAYMENTS = 8;

const ROW_CLASS = "flex w-full items-center gap-3 px-4 py-3 sm:px-5";
const PLATE_CLASS =
  "flex size-10 shrink-0 flex-col items-center justify-center rounded-control bg-success-500/10 text-success-text";

const Payment = ({ item }: { item: WalletEarningItem }) => {
  const { locale, t } = useLocale();
  const className =
    "flex min-h-11 items-center gap-3 pr-4 pl-17 text-sm tabular-nums sm:pr-5 sm:pl-18";
  const content = (
    <>
      <span className="flex-1 text-text-secondary">
        {formatClockTime(new Date(item.timestamp).toISOString(), locale)}
      </span>
      <span className="stock-amount font-medium text-text-primary">
        +{formatGhoFigure(item.amountWei, locale)} {NATIVE_TOKEN_SYMBOL}
      </span>
      {/* As wide as the arrow above, so that the figures stand in one column. */}
      <span className="flex size-icon-md shrink-0 items-center justify-center text-text-tertiary">
        {isValidTxHash(item.hash) ? (
          <ArrowTopRightOnSquareIcon aria-hidden className="size-icon-xs" />
        ) : null}
      </span>
    </>
  );

  return (
    <li>
      {isValidTxHash(item.hash) ? (
        <a
          className={cn(
            className,
            "outline-none transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
          )}
          href={`${BLOCK_EXPLORER_URL}/tx/${item.hash}`}
          onClick={hapticSelection}
          rel="noreferrer noopener"
          target="_blank"
          title={t("wallet.activity.viewOnExplorer")}
        >
          {content}
        </a>
      ) : (
        <div className={className}>{content}</div>
      )}
    </li>
  );
};

/** A day as one line; a tap opens the payments it is made of. */
const PaymentDay = memo(({ day }: { day: EarningsDay }) => {
  const { locale, t } = useLocale();
  const countPayments = usePaymentCount();
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  /** Not drawn until asked for, then kept for the way back. */
  const [wasOpened, setWasOpened] = useState(false);
  const [showsAll, setShowsAll] = useState(false);
  const date = new Date(day.start);
  const payments = showsAll ? day.items : day.items.slice(0, FIRST_PAYMENTS);

  return (
    <li className="border-border-subtle border-b last:border-b-0">
      <button
        aria-controls={listId}
        aria-expanded={isOpen}
        className={cn(
          ROW_CLASS,
          "text-left outline-none transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover active:bg-surface-hover"
        )}
        onClick={() => {
          hapticSelection();
          setWasOpened(true);
          setIsOpen((open) => !open);
        }}
        type="button"
      >
        <span aria-hidden className={PLATE_CLASS}>
          <span className="font-bold text-base leading-none">
            {date.getDate()}
          </span>
          <span className="mt-0.5 font-medium text-xs leading-none">
            {new Intl.DateTimeFormat(resolveLocaleTag(locale), {
              month: "short"
            }).format(date)}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-base text-text-primary leading-snug">
            {earningsDayName(day.start, locale, { isShort: true })}
          </span>
          <span className="block truncate text-sm text-text-secondary leading-snug">
            {countPayments(day.items.length)}
          </span>
        </span>
        <span className="stock-amount shrink-0 font-semibold text-base text-success-text tabular-nums">
          +{formatGhoFigure(day.totalWei, locale)} {NATIVE_TOKEN_SYMBOL}
        </span>
        <ChevronDownIcon
          aria-hidden
          className={cn(
            "size-icon-md shrink-0 text-text-tertiary transition-transform duration-200 ease-standard motion-reduce:transition-none",
            isOpen && "rotate-180"
          )}
        />
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-standard motion-reduce:transition-none",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
        )}
        id={listId}
        inert={!isOpen}
      >
        <div className="min-h-0 overflow-hidden">
          {wasOpened ? (
            <ul className="m-0 list-none pb-2">
              {payments.map((item) => (
                <Payment item={item} key={item.id} />
              ))}
              {payments.length < day.items.length ? (
                <li>
                  <button
                    className="flex min-h-11 w-full items-center pr-4 pl-17 text-left font-semibold text-brand-text text-sm outline-none hover:underline focus-visible:bg-surface-hover sm:pl-18"
                    onClick={() => {
                      hapticSelection();
                      setShowsAll(true);
                    }}
                    type="button"
                  >
                    {formatTranslation(t("wallet.showAllPayments"), {
                      count: day.items.length
                    })}
                  </button>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      </div>
    </li>
  );
});

const PaymentsSkeleton = () => (
  <div aria-busy="true" className="divide-y divide-border-subtle">
    {["a", "b", "c"].map((key) => (
      <div className={ROW_CLASS} key={key}>
        <Skeleton className="size-10 shrink-0 rounded-control" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-24 rounded" />
          <Skeleton className="h-3 w-16 rounded" />
        </div>
        <Skeleton className="h-3.5 w-20 shrink-0 rounded" />
        <Skeleton className="size-icon-md shrink-0 rounded" />
      </div>
    ))}
  </div>
);

interface WalletPaymentsProps {
  days: readonly EarningsDay[];
  hasMore: boolean;
  isError: boolean;
  isLoadingMore: boolean;
  isPending: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
}

/** Every payment the posts brought in, a line a day. */
const WalletPayments = ({
  days,
  hasMore,
  isError,
  isLoadingMore,
  isPending,
  onLoadMore,
  onRetry
}: WalletPaymentsProps) => {
  const { t } = useLocale();
  const { openComposeModal } = useNewPostModalStore();

  return (
    <section aria-label={t("wallet.payments")} className="space-y-2.5 pt-1">
      <h2 className="px-1 font-bold text-lg text-text-primary tracking-tight">
        {t("wallet.payments")}
      </h2>
      <div className={cn(SURFACE_CARD_CLASS, "overflow-hidden")}>
        {isPending ? (
          <PaymentsSkeleton />
        ) : days.length > 0 ? (
          <ul className="motion-fade-in m-0 list-none">
            {days.map((day) => (
              <PaymentDay day={day} key={day.start} />
            ))}
          </ul>
        ) : (
          <div className="motion-fade-in flex flex-col items-center px-6 py-10 text-center">
            <span
              aria-hidden
              className="flex size-14 items-center justify-center rounded-full bg-surface-inset text-text-secondary"
            >
              <BanknotesIcon className="size-icon-xl" />
            </span>
            <p
              className="mt-4 max-w-sm text-pretty text-base text-text-secondary leading-snug"
              role={isError ? "alert" : undefined}
            >
              {t(
                isError ? "wallet.activity.loadError" : "wallet.activity.empty"
              )}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {isError ? (
                <Button onClick={onRetry}>{t("wallet.activity.retry")}</Button>
              ) : (
                <>
                  <Button onClick={() => openComposeModal()}>
                    {t("navbar.createPost")}
                  </Button>
                  <Link
                    className="inline-flex min-h-11 items-center rounded-full px-3 font-semibold text-brand-text text-sm hover:underline"
                    to="/social-payment"
                  >
                    {t("stock.browse.howItWorks")}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
        {days.length > 0 && hasMore ? (
          <button
            className="flex min-h-12 w-full items-center justify-center gap-2 border-border-subtle border-t font-semibold text-brand-text text-sm outline-none transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
            disabled={isLoadingMore}
            onClick={() => {
              hapticSelection();
              onLoadMore();
            }}
            type="button"
          >
            {isLoadingMore ? (
              <Spinner size="sm" />
            ) : (
              t("wallet.activity.loadMore")
            )}
          </button>
        ) : null}
      </div>
    </section>
  );
};

export default WalletPayments;
