import { useEffect, useState } from "react";
import {
  getLeaderboardExclusionRevision,
  subscribeLeaderboardExclusionRevision
} from "@/helpers/leaderboardExclusionSnapshot";

export const useLeaderboardExclusionRevision = (): number => {
  const [revision, setRevision] = useState(getLeaderboardExclusionRevision);

  useEffect(
    () =>
      subscribeLeaderboardExclusionRevision(() => {
        setRevision(getLeaderboardExclusionRevision());
      }),
    []
  );

  return revision;
};
