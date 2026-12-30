import { memo } from "react";
import { SuggestedGroupsRow } from "@/components/Home/SuggestedGroupsCarousel";
import SearchAccountRow from "@/components/Search/SearchAccountRow";
import SearchRowSkeleton from "@/components/Search/SearchRowSkeleton";
import SearchSection from "@/components/Search/SearchSection";
import RecentSearches from "@/components/Shared/Search/RecentSearches";
import {
  StockMoverCards,
  StockMoverCardsSkeleton,
  useStockMovers
} from "@/components/Stock/StockMoversRail";
import { KnownFollowStatusProvider } from "@/context/BulkFollowStatusContext";
import useConnectSuggestions from "@/hooks/useConnectSuggestions";
import { useLocale } from "@/hooks/useLocale";
import { useTokenizedStockPickerCatalog } from "@/hooks/useTokenizedStock";
import type { AccountFragment } from "@/indexer/generated";
import { useSearchStore } from "@/store/persisted/useSearchStore";

const PEOPLE = 8;
/** The sidebar beside a wide page begins the same list with this many. */
const PEOPLE_IN_SIDEBAR = 3;
const CARDS_ROW_CLASS = "scroll-px-4 px-4 sm:scroll-px-5 sm:px-5";

/** Today's biggest moves among the stocks that can be bought here. */
const StartMovers = () => {
  const { t } = useLocale();
  const { data: catalog, isPending } = useTokenizedStockPickerCatalog();
  const movers = useStockMovers(catalog?.tokens ?? []);

  if (!isPending && movers.length === 0) {
    return null;
  }

  return (
    <SearchSection
      moreLabel={t("sidebar.stockMovers.seeAll")}
      moreTo="/stock"
      title={t("sidebar.stockMovers.title")}
    >
      {isPending ? (
        <StockMoverCardsSkeleton className={CARDS_ROW_CLASS} />
      ) : (
        <StockMoverCards className={CARDS_ROW_CLASS} tokens={movers} />
      )}
    </SearchSection>
  );
};

/** As many either way: a wide page goes on where its sidebar stops. */
const placeOf = (index: number): string | undefined => {
  if (index < PEOPLE_IN_SIDEBAR) {
    return "lg:hidden";
  }

  return index < PEOPLE ? undefined : "max-lg:hidden";
};

const StartPeople = ({
  onOpen
}: {
  onOpen: (account: AccountFragment) => void;
}) => {
  const { t } = useLocale();
  const { error, followStatusMap, isLoading, suggestedAccounts } =
    useConnectSuggestions({
      enabled: true,
      minCount: PEOPLE + PEOPLE_IN_SIDEBAR,
      showPinnedAccounts: true
    });
  const people = suggestedAccounts.slice(0, PEOPLE + PEOPLE_IN_SIDEBAR);

  if (error || (!isLoading && people.length === 0)) {
    return null;
  }

  return (
    <SearchSection
      moreLabel={t("sidebar.whoToFollow.showMore")}
      moreTo="/connect"
      title={t("sidebar.whoToFollow.title")}
    >
      {isLoading ? (
        <div aria-busy="true">
          {Array.from({ length: PEOPLE }, (_, index) => (
            <SearchRowSkeleton key={`search-person-${index}`} />
          ))}
        </div>
      ) : (
        <KnownFollowStatusProvider value={followStatusMap}>
          <ul className="m-0 list-none">
            {people.map((account, index) => (
              <SearchAccountRow
                account={account}
                className={placeOf(index)}
                key={account.address}
                onOpen={onOpen}
              />
            ))}
          </ul>
        </KnownFollowStatusProvider>
      )}
    </SearchSection>
  );
};

/**
 * The page before anything is typed: where the reader searched before, and what
 * is worth a look today. An empty search used to be one grey sentence.
 */
const SearchStart = () => {
  const { t } = useLocale();
  const { addRecent } = useSearchStore();

  return (
    <div className="motion-fade-in space-y-4 pt-1.5 pb-8">
      <RecentSearches />
      <StartMovers />
      <SearchSection
        moreLabel={t("sidebar.popularCommunities.showMore")}
        moreTo="/community"
        // The sidebar beside a wide page has the popular ones under that name.
        title={t("search.groups")}
      >
        <SuggestedGroupsRow />
      </SearchSection>
      {/* Last: who follows everyone already has nobody here, and nothing below
          it may move up when that turns out. */}
      <StartPeople
        onOpen={({ address }) => addRecent({ kind: "account", value: address })}
      />
    </div>
  );
};

export default memo(SearchStart);
