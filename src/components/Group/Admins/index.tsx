import { Link } from "react-router";
import GraphStatsShimmer from "@/components/Shared/Shimmer/GraphStatsShimmer";
import { buildGroupGraphListPath } from "@/helpers/groupGraphListPaths";
import { hapticSelection } from "@/helpers/haptics";
import humanize from "@/helpers/humanize";
import { profileStatLinkClassName } from "@/helpers/profileActionStyles";
import { useLocale } from "@/hooks/useLocale";
import {
  type GroupFragment,
  PageSize,
  useAdminsForQuery
} from "@/indexer/generated";

interface AdminCountProps {
  group: GroupFragment;
}

const AdminCount = ({ group }: AdminCountProps) => {
  const { t } = useLocale();

  const { data, loading } = useAdminsForQuery({
    variables: {
      request: {
        address: group.address,
        pageSize: PageSize.Fifty
      }
    }
  });

  if (loading) {
    return <GraphStatsShimmer count={1} />;
  }

  const count = data?.adminsFor.items.length ?? 0;

  if (count === 0) {
    return null;
  }

  const managersPath = buildGroupGraphListPath(group.address, "managers");
  const adminLabel =
    count === 1 ? t("group.admins.label") : t("group.admins.labelPlural");

  return (
    <Link
      aria-label={`${humanize(count)} ${adminLabel}`}
      className={profileStatLinkClassName}
      onClick={() => {
        hapticSelection();
      }}
      to={managersPath}
    >
      <span className="font-bold text-text-primary tabular-nums">
        {humanize(count)}
      </span>
      <span className="text-text-secondary">{adminLabel}</span>
    </Link>
  );
};

export default AdminCount;
