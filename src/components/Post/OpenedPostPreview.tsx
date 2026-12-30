import PostActionsIconShell from "@/components/Post/Actions/PostActionsIconShell";
import Skeleton from "@/components/Shared/Skeleton";
import { DETAIL_POST_ACTIONS_CLASS } from "@/data/constants";
import type { AnyPostFragment } from "@/indexer/generated";
import DetailPostLayout from "./DetailPostLayout";

/** Only the date and the counts under the post are not known yet. */
const OpenedPostPreview = ({ post }: { post: AnyPostFragment }) => (
  <DetailPostLayout
    post={post}
    renderContent={(body) => (
      <>
        {body}
        <div className="mt-2.5 mb-1 flex min-h-8 items-center gap-x-2.5">
          <Skeleton className="h-3 w-24 rounded" />
          <Skeleton className="h-3 w-14 rounded" />
        </div>
        <div className="divider" />
        <PostActionsIconShell
          className={DETAIL_POST_ACTIONS_CLASS}
          post={post}
        />
      </>
    )}
  />
);

export default OpenedPostPreview;
