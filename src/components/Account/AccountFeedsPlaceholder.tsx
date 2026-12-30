import FeedPostRowShimmer, {
  FEED_POST_ROW_SHIMMER_VARIANTS
} from "@/components/Shared/Shimmer/FeedPostRowShimmer";
import ProfileFeedTabsShimmer from "@/components/Shared/Shimmer/ProfileFeedTabsShimmer";
import { useAccountFeedTabStore } from "@/store/persisted/useAccountFeedTabStore";

interface AccountFeedsPlaceholderProps {
  /** Picks the tab this reader last had open on the profile. */
  address?: string;
}

/** Stable chrome for deferred / lazy profile feeds (tabs + post rows). */
const AccountFeedsPlaceholder = ({ address }: AccountFeedsPlaceholderProps) => {
  const { getFeedTypeForAddress } = useAccountFeedTabStore();

  return (
    <>
      <ProfileFeedTabsShimmer
        active={address ? getFeedTypeForAddress(address) : undefined}
      />
      <div aria-busy="true" aria-live="polite">
        {FEED_POST_ROW_SHIMMER_VARIANTS.slice(0, 4).map((variant, index) => (
          <FeedPostRowShimmer key={index} variant={variant} />
        ))}
      </div>
    </>
  );
};

export default AccountFeedsPlaceholder;
