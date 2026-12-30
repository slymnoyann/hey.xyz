import Web3Gate from "@/components/Common/Providers/Web3Gate";
import type { PostFragment } from "@/indexer/generated";
import ComposerModalSkeleton from "./ComposerModalSkeleton";
import ComposerProvider from "./ComposerProvider";
import ComposerSurface from "./ComposerSurface";
import { withEditorContext } from "./Editor";

interface ModalComposerProps {
  className?: string;
  feed?: string;
  group?: string;
  post?: PostFragment;
}

const ModalComposer = ({
  className,
  feed,
  group,
  post
}: ModalComposerProps) => (
  <Web3Gate fallback={<ComposerModalSkeleton />}>
    <ComposerProvider
      className={className}
      feed={feed}
      group={group}
      layout="modal"
      post={post}
    >
      <ComposerSurface />
    </ComposerProvider>
  </Web3Gate>
);

export default withEditorContext(ModalComposer);
