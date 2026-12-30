import SingleAccount from "@/components/Shared/Account/SingleAccount";
import SingleAccountShimmer from "@/components/Shared/Shimmer/SingleAccountShimmer";
import useConnectSuggestions from "@/hooks/useConnectSuggestions";
import { useOptimisticFollowStore } from "@/store/non-persisted/account/useOptimisticFollowStore";
import StepFooter from "./StepFooter";

const FOLLOW_GOAL = 3;
const SUGGESTION_LIMIT = 8;

/** Who to follow, in place; the counter fills as the buttons flip. */
const FollowStep = ({
  onNext,
  onSkip
}: {
  onNext: () => void;
  onSkip: () => void;
}) => {
  const { isLoading, suggestedAccounts } = useConnectSuggestions({
    enabled: true,
    minCount: SUGGESTION_LIMIT,
    showPinnedAccounts: true
  });
  const { followStateByAddress } = useOptimisticFollowStore();
  const accounts = suggestedAccounts.slice(0, SUGGESTION_LIMIT);
  const followedCount = accounts.filter(
    (account) =>
      followStateByAddress[account.address.toLowerCase()] ??
      Boolean(account.operations?.isFollowedByMe)
  ).length;

  return (
    <>
      <ul className="space-y-1 px-3 pb-4 sm:px-4">
        {isLoading && accounts.length === 0
          ? Array.from({ length: 5 }, (_, index) => (
              <li className="px-2 py-2" key={`follow-shimmer-${index}`}>
                <SingleAccountShimmer compactAvatar showFollowUnfollowButton />
              </li>
            ))
          : accounts.map((account) => (
              <li className="rounded-control px-2 py-2" key={account.address}>
                <SingleAccount
                  account={account}
                  compactAvatar
                  compactFollowButton
                  hideFollowsYouBadge
                  hideUnfollowButton
                  linkToAccount={false}
                  showBio={false}
                  showUserPreview={false}
                />
              </li>
            ))}
      </ul>
      <StepFooter
        meta={`${Math.min(followedCount, FOLLOW_GOAL)}/${FOLLOW_GOAL}`}
        onContinue={onNext}
        onSkip={onSkip}
      />
    </>
  );
};

export default FollowStep;
