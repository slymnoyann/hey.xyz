import { memo, useEffect, useState } from "react";
import { Link } from "react-router";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import SingleAccountShimmer from "@/components/Shared/Shimmer/SingleAccountShimmer";
import { KnownFollowStatusProvider } from "@/context/BulkFollowStatusContext";
import cn from "@/helpers/cn";
import {
  SIDEBAR_CARD_HEADER_LINK_CLASS,
  SIDEBAR_CARD_TITLE_CLASS
} from "@/helpers/designSystem";
import { hapticSelection } from "@/helpers/haptics";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import useConnectSuggestions from "@/hooks/useConnectSuggestions";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const SUGGESTION_COUNT = 3;

const SidebarSuggestedAccountsCard = ({
  variant = "sidebar"
}: {
  /** `feed` adds the row chrome used when the card is injected into a feed. */
  variant?: "feed" | "sidebar";
}) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const viewerAddress = currentAccount?.address ?? null;
  const [canRunQuery, setCanRunQuery] = useState(false);

  // Off the cold path: start once first paint and scrolling settle.
  useEffect(() => {
    setCanRunQuery(false);

    return scheduleIdle(
      () => {
        setCanRunQuery(true);
      },
      { timeoutMs: 1500 }
    );
  }, [viewerAddress]);

  // The top of the Connect list itself (pinned profiles first), so the card
  // and the Connect page never disagree on who comes first. Guests get it too:
  // who is worth following is the best reason to join.
  const { error, followStatusMap, isLoading, suggestedAccounts } =
    useConnectSuggestions({
      enabled: canRunQuery,
      minCount: SUGGESTION_COUNT,
      showPinnedAccounts: true
    });
  const suggestions = suggestedAccounts.slice(0, SUGGESTION_COUNT);

  if (error || (!isLoading && suggestions.length === 0)) {
    return null;
  }
  const card = (
    <div className={cn(SURFACE_CARD_CLASS, "overflow-hidden py-3")}>
      <div className="flex items-center justify-between gap-2 px-4 pb-2">
        <h2 className={SIDEBAR_CARD_TITLE_CLASS}>
          {t("sidebar.whoToFollow.title")}
        </h2>
        <Link
          className={SIDEBAR_CARD_HEADER_LINK_CLASS}
          onClick={() => hapticSelection()}
          to="/connect"
        >
          {t("sidebar.whoToFollow.showMore")}
        </Link>
      </div>

      <ul className="!list-none m-0 flex flex-col gap-1 px-2 [list-style:none]">
        {isLoading ? (
          Array.from({ length: SUGGESTION_COUNT }).map((_, index) => (
            <li className="px-2 py-1.5" key={`suggested-account-${index}`}>
              <SingleAccountShimmer compactAvatar showFollowUnfollowButton />
            </li>
          ))
        ) : (
          <KnownFollowStatusProvider value={followStatusMap}>
            {suggestions.map((account) => (
              <li
                className="rounded-control px-2 py-1.5 transition-colors duration-150 ease-standard hover:bg-surface-hover"
                key={account.address}
              >
                <SingleAccount
                  account={account}
                  compactAvatar
                  compactFollowButton
                  hideFollowsYouBadge
                  hideUnfollowButton
                  showBio={false}
                />
              </li>
            ))}
          </KnownFollowStatusProvider>
        )}
      </ul>
    </div>
  );

  if (variant === "feed") {
    return <div className="w-full min-w-0 px-4 py-4 sm:px-5">{card}</div>;
  }

  return card;
};

export default memo(SidebarSuggestedAccountsCard);
