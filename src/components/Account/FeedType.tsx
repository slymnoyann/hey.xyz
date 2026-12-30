import {
  type Dispatch,
  type SetStateAction,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import AccountFeedSearch from "@/components/Account/AccountFeedSearch";
import Tabs from "@/components/Shared/UI/Tabs";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import { AccountFeedType } from "@/data/enums";
import { hapticSelection } from "@/helpers/haptics";
import { runStickyTabReTap } from "@/helpers/runStickyTabReTap";
import { followSlidingHeader } from "@/helpers/scroll/slidingHeader";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { bumpAccountFeedSoftRefresh } from "@/store/non-persisted/account/useAccountFeedManualRefreshStore";
import { PROFILE_TABS_BAR_CLASS } from "./profileLayout";

interface FeedTypeProps {
  address: string;
  feedType: AccountFeedType;
  searchText: string;
  setFeedType: Dispatch<SetStateAction<AccountFeedType>>;
  onSearchTextChange: (value: string) => void;
}

const TAB_DEFINITIONS: { nameKey: TranslationKey; type: AccountFeedType }[] = [
  { nameKey: "account.feed.feed", type: AccountFeedType.Feed },
  { nameKey: "account.feed.replies", type: AccountFeedType.Replies },
  { nameKey: "account.feed.media", type: AccountFeedType.Media }
];

const FeedType = ({
  address,
  feedType,
  searchText,
  setFeedType,
  onSearchTextChange
}: FeedTypeProps) => {
  const { t } = useLocale();
  const mainColumnScrollRef = useActiveScrollContainerRef();
  const [isSearchExpanded, setIsSearchExpanded] = useState(
    () => searchText.length > 0
  );
  const tabs = TAB_DEFINITIONS.map((tab) => ({
    name: t(tab.nameKey),
    type: tab.type
  }));

  useEffect(() => {
    setIsSearchExpanded(false);
  }, [address]);

  const barRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const scrollEl = mainColumnScrollRef?.current;

    if (scrollEl && barRef.current) {
      return followSlidingHeader(scrollEl, barRef.current);
    }
  }, [mainColumnScrollRef]);

  return (
    <div className={PROFILE_TABS_BAR_CLASS} data-sticky-feed-bar ref={barRef}>
      {isSearchExpanded ? (
        <div className="flex min-h-11 items-center">
          <AccountFeedSearch
            isExpanded
            key={`${address}-open`}
            onChange={onSearchTextChange}
            onExpandedChange={setIsSearchExpanded}
            value={searchText}
          />
        </div>
      ) : (
        // Same tab family as Home: one underline bar everywhere on the phone,
        // instead of an underline feed plus a segmented control one tap away.
        <div className="flex min-h-11 items-center gap-2">
          <div className="min-w-0 flex-1">
            <Tabs
              active={feedType}
              activeVariant="brand-underline"
              ariaLabel={t("account.feed.feed")}
              layout="stretch"
              layoutId="account_tab"
              setActive={(type) => {
                const nextType = type as AccountFeedType;
                hapticSelection();

                if (nextType === feedType) {
                  runStickyTabReTap({
                    onScrollToTop: () => {
                      scrollMainColumnToTop(
                        mainColumnScrollRef?.current ?? null
                      );
                    },
                    onSoftRefresh: () => {
                      bumpAccountFeedSoftRefresh(address, feedType);
                    },
                    scrollElement: mainColumnScrollRef?.current ?? null
                  });
                  return;
                }

                setFeedType(nextType);
              }}
              size="base"
              tabs={tabs}
            />
          </div>
          <div
            aria-hidden
            className="mx-0.5 h-5 w-px shrink-0 bg-border-default"
          />
          <AccountFeedSearch
            isExpanded={false}
            key={`${address}-closed`}
            onChange={onSearchTextChange}
            onExpandedChange={setIsSearchExpanded}
            value={searchText}
          />
        </div>
      )}
    </div>
  );
};

export default FeedType;
