import type { TimelineItemFragment } from "@/indexer/generated";
import Combined from "./Combined";
import Reposted from "./Reposted";

const getCanCombined = (aggregations: number[]) => {
  // show combined reactions if more than 2 items in aggregations
  return aggregations.filter((n) => n > 0).length > 1;
};

interface ActionTypeProps {
  timelineItem: TimelineItemFragment;
}

const ActionType = ({ timelineItem }: ActionTypeProps) => {
  const { reposts } = timelineItem;
  const canCombined = getCanCombined([reposts?.length || 0]);

  if (canCombined) {
    return <Combined timelineItem={timelineItem} />;
  }

  if (reposts?.length) {
    return <Reposted reposts={reposts} />;
  }

  return null;
};

export default ActionType;
