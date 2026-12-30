import { memo, useId, useMemo } from "react";
import SuggestedGroupCard from "@/components/Shared/Group/SuggestedGroupCard";
import ScrollRow from "@/components/Shared/ScrollRow";
import isSameAddress from "@/helpers/isSameAddress";
import { sortSuggestedGroupsByMembership } from "@/helpers/sortSuggestedGroupsByMembership";
import { useLocale } from "@/hooks/useLocale";
import useSuggestedGroups from "@/hooks/useSuggestedGroups";
import { useAccountStore } from "@/store/persisted/useAccountStore";

/** The app's communities but the reader's own, those not joined yet first. */
const useVisibleSuggestedGroups = () => {
  const { currentAccount } = useAccountStore();
  const { items, refetch } = useSuggestedGroups();
  const visibleItems = useMemo(
    () =>
      sortSuggestedGroupsByMembership(
        items.filter(
          ({ group }) => !isSameAddress(group?.owner, currentAccount?.address)
        )
      ),
    [currentAccount?.address, items]
  );

  return {
    // Never empty: the addresses are known before the communities are.
    cards: visibleItems.length > 0 ? visibleItems : items,
    hasJoinedAll:
      visibleItems.length > 0 &&
      visibleItems.every((item) => Boolean(item.group?.operations?.isMember)),
    refetch
  };
};

/** The communities as cards side by side. */
export const SuggestedGroupsRow = () => {
  const { cards, refetch } = useVisibleSuggestedGroups();

  return (
    <ScrollRow className="min-h-[212px] scroll-px-4 gap-3 px-4 sm:scroll-px-5 sm:px-5 md:min-h-[236px] md:gap-4">
      {cards.map((item) => (
        <SuggestedGroupCard
          address={item.address}
          group={item.group}
          key={item.address}
          onJoined={refetch}
        />
      ))}
    </ScrollRow>
  );
};

const SuggestedGroupsCarousel = () => {
  const { t } = useLocale();
  const headingId = useId();
  const { hasJoinedAll } = useVisibleSuggestedGroups();

  return (
    <section
      aria-labelledby={headingId}
      className="relative min-h-[20.375rem] w-full min-w-0 border-border-subtle border-b bg-surface-canvas py-4 [contain-intrinsic-size:auto_326px] [content-visibility:auto] md:min-h-[21.1875rem] md:py-5 lg:min-h-[21.8125rem] md:[contain-intrinsic-size:auto_339px] lg:[contain-intrinsic-size:auto_349px]"
      data-suggested-groups="row"
      data-suppress-home-feed-swipe=""
    >
      <header className="mb-3 px-4 sm:px-5 md:mb-4">
        <h2
          className="text-balance text-left font-semibold text-lg text-text-primary leading-snug"
          id={headingId}
        >
          {hasJoinedAll
            ? t("home.feed.suggestedGroups.titleJoined")
            : t("home.feed.suggestedGroups.title")}
        </h2>
        <p className="mt-1 text-left text-sm text-text-secondary leading-snug">
          {t("home.feed.suggestedGroups.subtitle")}
        </p>
      </header>
      <SuggestedGroupsRow />
    </section>
  );
};

export default memo(SuggestedGroupsCarousel);
