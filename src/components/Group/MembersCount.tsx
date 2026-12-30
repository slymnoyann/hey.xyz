import { Link } from "react-router";
import GraphStatsShimmer from "@/components/Shared/Shimmer/GraphStatsShimmer";
import { buildGroupGraphListPath } from "@/helpers/groupGraphListPaths";
import { hapticSelection } from "@/helpers/haptics";
import humanize from "@/helpers/humanize";
import { profileStatLinkClassName } from "@/helpers/profileActionStyles";
import { useLocale } from "@/hooks/useLocale";
import { type GroupFragment, useGroupStatsQuery } from "@/indexer/generated";

interface MembersCountProps {
  group: GroupFragment;
}

const MembersCount = ({ group }: MembersCountProps) => {
  const { t } = useLocale();

  const { data, loading } = useGroupStatsQuery({
    variables: { request: { group: group.address } }
  });

  if (loading) {
    return <GraphStatsShimmer count={1} />;
  }

  if (!data) {
    return null;
  }

  const stats = data.groupStats;
  const membersPath = buildGroupGraphListPath(group.address, "members");
  const memberCount = stats?.totalMembers ?? 0;
  const memberLabel =
    memberCount === 1 ? t("group.members.member") : t("group.members.members");

  return (
    <Link
      aria-label={`${humanize(memberCount)} ${memberLabel}`}
      className={profileStatLinkClassName}
      onClick={() => {
        hapticSelection();
      }}
      to={membersPath}
    >
      <span className="font-bold text-text-primary tabular-nums">
        {humanize(memberCount)}
      </span>
      <span className="text-text-secondary">{memberLabel}</span>
    </Link>
  );
};

export default MembersCount;
