import Skeleton from "@/components/Shared/Skeleton";

const PostEditHistoryShimmer = () => {
  return (
    <div className="space-y-0">
      {Array.from({ length: 3 }).map((_, index) => (
        <article
          className="divider border-border-default px-5 py-4"
          key={index}
        >
          <Skeleton className="mb-2 h-3 w-24 rounded" />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-full rounded" />
            <Skeleton className="h-3.5 w-11/12 rounded" />
            {index === 0 ? <Skeleton className="h-3.5 w-2/3 rounded" /> : null}
          </div>
        </article>
      ))}
    </div>
  );
};

export default PostEditHistoryShimmer;
