import { useState } from "react";
import GraphStatsShimmer from "@/components/Shared/Shimmer/GraphStatsShimmer";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import LeaveStill from "@/components/Shared/UI/LeaveStill";
import Modal from "@/components/Shared/UI/Modal";
import { hapticSelection } from "@/helpers/haptics";
import humanize from "@/helpers/humanize";
import { profileStatLinkClassName } from "@/helpers/profileActionStyles";
import { useLocale } from "@/hooks/useLocale";
import { PageSize, useGroupMembershipRequestsQuery } from "@/indexer/generated";
import Requests from "./Requests";

interface RequestsCountProps {
  groupAddress: string;
}

const RequestsCount = ({ groupAddress }: RequestsCountProps) => {
  const { t } = useLocale();
  const [showMemberRequestsModal, setShowMemberRequestsModal] = useState(false);

  const { data, loading } = useGroupMembershipRequestsQuery({
    variables: {
      request: {
        group: groupAddress,
        pageSize: PageSize.Fifty
      }
    }
  });

  if (loading) {
    return <GraphStatsShimmer count={1} />;
  }

  const count = data?.groupMembershipRequests.items.length ?? 0;
  const hasMore = data?.groupMembershipRequests.pageInfo.next;
  const requestLabel =
    count === 1 ? t("group.requests.label") : t("group.requests.labelPlural");

  // The last request handled takes the count and its dialog away.
  return (
    <DialogPresence>
      {count > 0 ? (
        <>
          <button
            aria-label={`${humanize(count)}${hasMore ? "+" : ""} ${requestLabel}`}
            className={profileStatLinkClassName}
            onClick={() => {
              hapticSelection();
              setShowMemberRequestsModal(true);
            }}
            type="button"
          >
            <span className="font-bold text-text-primary tabular-nums">
              {humanize(count)}
              {hasMore ? "+" : null}
            </span>
            <span className="text-text-secondary">{requestLabel}</span>
          </button>
          <Modal
            onClose={() => setShowMemberRequestsModal(false)}
            show={showMemberRequestsModal}
            size="xs"
            title={t("group.requests.title")}
          >
            <LeaveStill>
              <Requests groupAddress={groupAddress} />
            </LeaveStill>
          </Modal>
        </>
      ) : null}
    </DialogPresence>
  );
};

export default RequestsCount;
