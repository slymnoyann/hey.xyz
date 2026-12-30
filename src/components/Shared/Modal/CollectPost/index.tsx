import CollectActionBody, {
  CollectActionSkeleton
} from "@/components/Post/OpenAction/CollectAction/CollectActionBody";
import { usePostQuery } from "@/indexer/generated";
import { useCollectPostModalStore } from "@/store/non-persisted/modal/useCollectPostModalStore";

interface CollectPostProps {
  postSlug?: string;
}

const CollectPost = ({ postSlug }: CollectPostProps) => {
  const { setShowCollectPostModal } = useCollectPostModalStore();
  const { data, loading } = usePostQuery({
    skip: !postSlug,
    variables: { request: { post: postSlug as string } }
  });

  if (loading || !data?.post) {
    return <CollectActionSkeleton />;
  }

  return (
    <CollectActionBody
      post={data.post}
      setShowCollectModal={(show) => {
        setShowCollectPostModal(
          typeof show === "function" ? show(true) : show,
          postSlug
        );
      }}
    />
  );
};

export default CollectPost;
