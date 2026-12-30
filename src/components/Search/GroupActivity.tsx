import { useEffect, useRef, useState } from "react";
import { SEARCH_ROW_META_CLASS } from "@/components/Search/searchRow";
import { GroupProfileFeedType } from "@/data/enums";
import { buildGroupFeedPostsRequest } from "@/helpers/buildGroupFeedPostsRequest";
import cn from "@/helpers/cn";
import { communityActivity } from "@/helpers/communityActivity";
import humanize from "@/helpers/humanize";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  type GroupFragment,
  PostType,
  useGroupStatsQuery,
  usePostsAuthorFeedKeysQuery
} from "@/indexer/generated";

/** How many are in it, and when somebody last wrote: is it alive? */
const GroupActivity = ({
  group,
  isActive
}: {
  group: GroupFragment;
  isActive: boolean;
}) => {
  const { locale, t } = useLocale();
  const lineRef = useRef<HTMLSpanElement>(null);
  const [isSeen, setIsSeen] = useState(false);

  useEffect(() => {
    const line = lineRef.current;

    if (!line || !isActive || isSeen) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setIsSeen(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsSeen(true);
        }
      },
      // A little ahead, so that the line is there before the row is.
      { rootMargin: "50% 0px" }
    );
    observer.observe(line);

    return () => observer.disconnect();
  }, [isActive, isSeen]);

  const { data: stats } = useGroupStatsQuery({
    skip: !isSeen,
    variables: { request: { group: group.address } }
  });
  const feed = group.feed?.address;
  const request = buildGroupFeedPostsRequest(
    feed ?? "",
    GroupProfileFeedType.Feed
  );
  const { data: posts } = usePostsAuthorFeedKeysQuery({
    fetchPolicy: "cache-first",
    skip: !feed || !isSeen,
    variables: {
      request: {
        ...request,
        filter: {
          ...request.filter,
          postTypes: [PostType.Root, PostType.Quote, PostType.Comment]
        }
      }
    }
  });
  const { latest } = communityActivity(
    posts?.posts.items ?? [],
    Boolean(posts?.posts.pageInfo.next)
  );
  const count = stats?.groupStats?.totalMembers;
  const facts = [
    typeof count === "number"
      ? formatTranslation(
          t(
            count === 1
              ? "sidebar.popularCommunities.memberSingular"
              : "sidebar.popularCommunities.memberPlural"
          ),
          { count: humanize(count) }
        )
      : null,
    latest
      ? `${t("experience.latest")} ${new Date(latest).toLocaleDateString(
          locale,
          { day: "numeric", month: "short" }
        )}`
      : null
  ].filter((fact) => fact !== null);

  return (
    <span
      className={cn(SEARCH_ROW_META_CLASS, "block min-h-[1lh]")}
      ref={lineRef}
    >
      {facts.length > 0 ? (
        <span className="motion-fade-in">{facts.join(" · ")}</span>
      ) : null}
    </span>
  );
};

export default GroupActivity;
