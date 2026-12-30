import { WalletIcon } from "@heroicons/react/24/outline";
import { useCallback, useMemo } from "react";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { NATIVE_TOKEN_SYMBOL } from "@/data/constants";
import cn from "@/helpers/cn";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { balanceRaw } from "@/helpers/withdrawAmount";
import { useVisibilityChange } from "@/hooks/browserHooks";
import useAccountAuthorSocialPaymentTotalFromDb from "@/hooks/useAccountAuthorSocialPaymentTotalFromDb";
import useHiddenStockAmounts from "@/hooks/useHiddenStockAmounts";
import { useLocale } from "@/hooks/useLocale";
import useWalletEarnings from "@/hooks/useWalletEarnings";
import {
  type AccountFragment,
  type BalancesBulkQuery,
  useBalancesBulkQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import WalletBalanceCard from "./WalletBalanceCard";
import WalletEarnings from "./WalletEarnings";
import WalletPayments from "./WalletPayments";
import WalletStocksLink from "./WalletStocksLink";

const BALANCE_POLL_MS = 30_000;

const nativeBalanceOf = (
  items: BalancesBulkQuery["balancesBulk"] | undefined
): bigint | undefined => {
  if (!items) {
    return undefined;
  }

  const native = items.find(
    (item) =>
      item.__typename === "NativeAmount" &&
      item.asset.symbol === NATIVE_TOKEN_SYMBOL
  );

  return native?.__typename === "NativeAmount"
    ? balanceRaw(String(native.value))
    : 0n;
};

const MemberWallet = ({ account }: { account: AccountFragment }) => {
  const { t } = useLocale();
  const isVisible = useVisibilityChange();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  useHiddenStockAmounts();

  const handleTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  const { data, error, refetch } = useBalancesBulkQuery({
    fetchPolicy: "cache-and-network",
    pollInterval: isVisible ? BALANCE_POLL_MS : 0,
    variables: {
      request: { address: account.address, includeNative: true, tokens: [] }
    }
  });
  const balanceWei = useMemo(
    // Without an answer the card must not stay grey for good.
    () => nativeBalanceOf(data?.balancesBulk) ?? (error ? 0n : undefined),
    [data?.balancesBulk, error]
  );
  const { isPending: isTotalPending, totalWei = 0n } =
    useAccountAuthorSocialPaymentTotalFromDb(account.address);
  const earnings = useWalletEarnings({
    address: account.address,
    hasEarned: totalWei > 0n
  });
  // Until the total is in, an empty week may still have something behind it.
  const isSearching =
    earnings.isPending ||
    earnings.isSearching ||
    (isTotalPending && earnings.days.length === 0);

  return (
    <PageLayoutFeed noIndex title={t("wallet.title")}>
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton path="/" />}
        onTitleClick={handleTitleClick}
        title={t("wallet.title")}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <div
        className={cn(
          PROFILE_SHELL_CLASS,
          // White down to the foot of a phone, without more to scroll.
          "min-w-0 max-md:shadow-[0_50dvh_0_0_var(--color-surface-raised)]"
        )}
      >
        <div className="page-enter min-w-0 space-y-4 px-3.5 py-4 sm:p-5">
          <WalletBalanceCard
            account={account}
            balanceWei={balanceWei}
            onBalanceChange={() => void refetch()}
          />
          <WalletStocksLink />
          <WalletEarnings
            days={earnings.days}
            isTotalPending={isTotalPending}
            isWeekPending={earnings.isPending}
            isWeekUnknown={earnings.isError && earnings.days.length === 0}
            totalWei={totalWei}
          />
          <WalletPayments
            days={earnings.days}
            hasMore={earnings.hasMore}
            isError={earnings.isError}
            isLoadingMore={earnings.isLoadingMore}
            isPending={isSearching}
            onLoadMore={earnings.loadMore}
            onRetry={earnings.refetch}
          />
        </div>
      </div>
    </PageLayoutFeed>
  );
};

const Wallet = () => {
  const { currentAccount } = useAccountStore();

  if (!currentAccount) {
    return (
      <NotLoggedIn
        icon={<WalletIcon aria-hidden className="size-icon-xl" />}
        pageTitleKey="wallet.notLoggedIn.pageTitle"
        pointsKey="guest.walls.wallet.points"
        titleKey="guest.walls.wallet.title"
      />
    );
  }

  return (
    <MemberWallet
      account={currentAccount as AccountFragment}
      // Another account is another wallet, not new figures in this one.
      key={currentAccount.address}
    />
  );
};

export default Wallet;
