import { useCallback } from "react";
import { useSearchParams } from "react-router";
import type { HomeFeedType } from "@/data/enums";
import {
  HOME_FEED_TAB_QUERY_KEY,
  homeFeedTabToQuery
} from "@/helpers/homeFeedTabQuery";
import { useHomeTabStore } from "@/store/persisted/useHomeTabStore";

export const useSetHomeFeedType = () => {
  const { setFeedType } = useHomeTabStore();
  const [searchParams, setSearchParams] = useSearchParams();

  return useCallback(
    (nextType: HomeFeedType) => {
      setFeedType(nextType);

      const nextParams = new URLSearchParams(searchParams);
      nextParams.set(HOME_FEED_TAB_QUERY_KEY, homeFeedTabToQuery(nextType));
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setFeedType, setSearchParams]
  );
};
