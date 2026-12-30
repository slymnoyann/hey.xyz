import { memo, useEffect, useState } from "react";
import FeedType from "@/components/Group/FeedType";
import GroupFeed from "@/components/Group/GroupFeed";
import { GroupProfileFeedType } from "@/data/enums";
import { preloadProfileTabPanels } from "@/helpers/preloadTabPanels";

interface GroupProfileFeedsProps {
  feed: string;
  groupAddress: string;
}

const GroupProfileFeeds = ({ feed, groupAddress }: GroupProfileFeedsProps) => {
  const [feedType, setFeedType] = useState(GroupProfileFeedType.Feed);

  useEffect(() => {
    preloadProfileTabPanels();
  }, []);

  return (
    <>
      <FeedType feedType={feedType} setFeedType={setFeedType} />
      <GroupFeed
        feed={feed}
        groupAddress={groupAddress}
        key={`${feed}-${feedType}`}
        type={feedType}
      />
    </>
  );
};

export default memo(GroupProfileFeeds);
