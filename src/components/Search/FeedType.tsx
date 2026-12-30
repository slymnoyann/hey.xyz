import { useApolloClient } from "@apollo/client";
import { useCallback } from "react";
import { PAGE_TABS_CLASS } from "@/components/Shared/layoutShell";
import TabsFeedHeader from "@/components/Shared/UI/TabsFeedHeader";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import {
  prefetchSearchAccountsQuery,
  prefetchSearchGroupsQuery,
  prefetchSearchPostsQuery
} from "@/helpers/prefetchSearchPostsQuery";
import { runStickyTabReTap } from "@/helpers/runStickyTabReTap";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import useIsMobileViewport from "@/hooks/useIsMobileViewport";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { bumpSearchFeedSoftRefresh } from "@/store/non-persisted/search/useSearchFeedManualRefreshStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

export enum SearchTabFocus {
  Accounts = "ACCOUNTS",
  Posts = "POSTS",
  Groups = "GROUPS"
}

const TAB_DEFINITIONS: { nameKey: TranslationKey; type: SearchTabFocus }[] = [
  { nameKey: "search.accounts", type: SearchTabFocus.Accounts },
  { nameKey: "search.posts", type: SearchTabFocus.Posts },
  { nameKey: "search.groups", type: SearchTabFocus.Groups }
];

/** As they stand in the bar, for the swipe from one to the next. */
export const SEARCH_TABS: readonly SearchTabFocus[] = TAB_DEFINITIONS.map(
  ({ type }) => type
);

interface FeedTypeProps {
  feedType: SearchTabFocus;
  /** Without words there is nothing to sort by kind, and the bar folds away. */
  isOpen: boolean;
  onChange: (type: SearchTabFocus) => void;
  prefetchQuery: string;
  searchQuery: string;
}

const FeedType = ({
  feedType,
  isOpen,
  onChange,
  prefetchQuery,
  searchQuery
}: FeedTypeProps) => {
  const { t } = useLocale();
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const isMobileViewport = useIsMobileViewport();

  const handleChange = (type: string) => {
    const nextType = type as SearchTabFocus;
    hapticSelection();

    if (nextType !== feedType) {
      onChange(nextType);
      return;
    }

    runStickyTabReTap({
      onScrollToTop: () => {
        scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
      },
      onSoftRefresh: () => {
        if (searchQuery) {
          bumpSearchFeedSoftRefresh(nextType, searchQuery);
        }
      },
      scrollElement: mainColumnScrollRef?.current ?? null
    });
  };

  const handleTabIntent = useCallback(
    (type: string) => {
      if (!prefetchQuery) {
        return;
      }

      if (type === SearchTabFocus.Accounts) {
        prefetchSearchAccountsQuery(apolloClient, prefetchQuery);
      } else if (type === SearchTabFocus.Groups) {
        prefetchSearchGroupsQuery(apolloClient, prefetchQuery);
      } else if (currentAccount) {
        prefetchSearchPostsQuery(apolloClient, prefetchQuery);
      }
    },
    [apolloClient, currentAccount, prefetchQuery]
  );

  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-200 ease-standard",
        isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
      )}
      inert={!isOpen}
    >
      <div className="min-h-0 overflow-hidden">
        <TabsFeedHeader
          active={feedType}
          ariaLabel={t("navbar.search")}
          className={PAGE_TABS_CLASS}
          disableUnderlineLayoutAnimation={isMobileViewport}
          flexFillTabs
          layout="scroll"
          layoutId="search_tab"
          onTabIntent={handleTabIntent}
          setActive={handleChange}
          size="sm"
          stableTabMetrics
          tabs={TAB_DEFINITIONS.map(({ nameKey, type }) => ({
            name: t(nameKey),
            type
          }))}
        />
      </div>
    </div>
  );
};

export default FeedType;
