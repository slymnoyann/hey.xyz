import type { ReactNode } from "react";
import { memo } from "react";
import ContentWarningPostHider from "@/components/Shared/Post/ContentWarningPostHider";
import { shouldGatePostContentWarning } from "@/helpers/contentWarning";
import { resolveTargetPostFromAny } from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface ContentWarningGateProps {
  children: ReactNode;
  post: AnyPostFragment;
}

const ContentWarningGate = ({ children, post }: ContentWarningGateProps) => {
  const { currentAccount } = useAccountStore();
  const warning = shouldGatePostContentWarning({
    post,
    viewerAddress: currentAccount?.address
  });

  if (!warning) {
    return children;
  }

  const targetPost = resolveTargetPostFromAny(post);
  const postId = targetPost?.id ?? post.id;

  return (
    <ContentWarningPostHider postId={postId} warning={warning}>
      {children}
    </ContentWarningPostHider>
  );
};

export default memo(ContentWarningGate);
