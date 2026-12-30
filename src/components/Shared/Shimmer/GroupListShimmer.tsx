import { memo } from "react";
import SingleGroupShimmer from "./SingleGroupShimmer";

const GroupListShimmer = () => {
  return (
    <div className="divide-y divide-border-default">
      {Array.from({ length: 5 }).map((_, index) => (
        <SingleGroupShimmer
          className="px-4 py-3 sm:px-5"
          isBig
          key={index}
          showDescription
          showJoinLeaveButton
        />
      ))}
    </div>
  );
};

export default memo(GroupListShimmer);
