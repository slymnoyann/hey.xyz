import { memo } from "react";
import SingleAccountShimmer from "./SingleAccountShimmer";

const AccountListShimmer = () => {
  return (
    <div className="divide-y divide-border-default">
      {Array.from({ length: 5 }).map((_, index) => (
        <SingleAccountShimmer
          className="p-5"
          key={index}
          showBio
          showFollowUnfollowButton
        />
      ))}
    </div>
  );
};

export default memo(AccountListShimmer);
