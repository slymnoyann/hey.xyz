import { Link } from "react-router";
import GraphStatsShimmer from "@/components/Shared/Shimmer/GraphStatsShimmer";
import { buildAccountGraphListPath } from "@/helpers/accountMatchesProfileRoute";
import getAccount from "@/helpers/getAccount";
import { hapticSelection } from "@/helpers/haptics";
import humanize from "@/helpers/humanize";
import { profileStatLinkClassName } from "@/helpers/profileActionStyles";
import sanitizeGraphFollowCount from "@/helpers/sanitizeGraphFollowCount";
import { useLocale } from "@/hooks/useLocale";
import {
  type AccountFragment,
  useAccountStatsQuery
} from "@/indexer/generated";

interface GraphFollowStats {
  followers: number;
  following: number;
}

interface FolloweringsProps {
  account: AccountFragment;
  graphFollowStats?: GraphFollowStats | null;
}

const Followerings = ({ account, graphFollowStats }: FolloweringsProps) => {
  const { t } = useLocale();

  const { data, loading } = useAccountStatsQuery({
    fetchPolicy: "cache-first",
    notifyOnNetworkStatusChange: false,
    skip: Boolean(graphFollowStats),
    variables: { request: { account: account.address } }
  });

  const rawStats = graphFollowStats ?? data?.accountStats.graphFollowStats;

  if (loading && !rawStats) {
    return (
      <div className="pt-0.5">
        <GraphStatsShimmer count={2} />
      </div>
    );
  }

  if (!rawStats) {
    return null;
  }

  const following = sanitizeGraphFollowCount(rawStats.following);
  const followers = sanitizeGraphFollowCount(rawStats.followers);
  const accountLink = getAccount(account).link;
  const followingPath = buildAccountGraphListPath(accountLink, "following");
  const followersPath = buildAccountGraphListPath(accountLink, "followers");

  const statLinkClassName = profileStatLinkClassName;

  return (
    <div className="-mx-0.5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <Link
        aria-label={`${humanize(following)} ${t("account.following")}`}
        className={statLinkClassName}
        onClick={() => {
          hapticSelection();
          umami.track("open_following");
        }}
        to={followingPath}
      >
        <span className="font-semibold text-text-primary tabular-nums">
          {humanize(following)}
        </span>
        <span className="text-text-secondary">{t("account.following")}</span>
      </Link>
      <Link
        aria-label={`${humanize(followers)} ${
          followers === 1 ? t("account.follower") : t("account.followers")
        }`}
        className={statLinkClassName}
        onClick={() => {
          hapticSelection();
          umami.track("open_followers");
        }}
        to={followersPath}
      >
        <span className="font-semibold text-text-primary tabular-nums">
          {humanize(followers)}
        </span>
        <span className="text-text-secondary">
          {followers === 1 ? t("account.follower") : t("account.followers")}
        </span>
      </Link>
    </div>
  );
};

export default Followerings;
