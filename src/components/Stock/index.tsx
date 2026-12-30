import { useCallback } from "react";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import SidebarStockMoversCard from "@/components/Shared/Sidebar/SidebarStockMoversCard";
import StockHoldings from "@/components/Stock/StockHoldings";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import cn from "@/helpers/cn";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";

/**
 * Tokenized stocks, readable without an account.
 *
 * The catalog and its prices are public, so a visitor gets the whole list and
 * can look up a symbol before signing up; only the balances need a wallet. The
 * wall this page used to show hid the one thing the page is for — which is why
 * it now matches the Premium page instead of asking for a login first.
 */
const Stock = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();

  const handleTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  return (
    <PageLayoutFeed
      sidebarCards={<SidebarStockMoversCard />}
      title={t("stock.pageTitle")}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton path={currentAccount ? "/wallet" : undefined} />}
        onTitleClick={handleTitleClick}
        title={t("stock.pageTitle")}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <div className={cn(PROFILE_SHELL_CLASS, "min-w-0 overflow-x-clip")}>
        <div className="min-w-0 space-y-6 px-3.5 py-4 sm:p-5">
          {currentAccount && !currentAccount.owner ? (
            <p className="px-1 py-3 text-sm text-text-secondary">
              {t("stock.ownerRequired")}
            </p>
          ) : (
            <StockHoldings owner={currentAccount?.owner ?? null} />
          )}
        </div>
      </div>
    </PageLayoutFeed>
  );
};

export default Stock;
