import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useState
} from "react";
import { useVisiblePostComments } from "@/hooks/useVisiblePostComments";
import type { PostFragment } from "@/indexer/generated";

type VisiblePostComments = ReturnType<typeof useVisiblePostComments>;

interface PostCommentsContextValue extends VisiblePostComments {
  /** False while the comment queries wait for the route LCP to settle. */
  commentsEnabled: boolean;
  enableNotRelevant: () => void;
  postId: string;
}

const PostCommentsContext = createContext<PostCommentsContextValue | null>(
  null
);

interface PostCommentsProviderProps {
  children: ReactNode;
  enabled?: boolean;
  postId: string;
  threadRootPost: PostFragment | null;
}

/**
 * Runs the comment queries for a post detail page exactly once and shares the
 * result with every consumer (comment feed, not-relevant feed, stat
 * verification, stat counts). Without this, each consumer mounted its own
 * useVisiblePostComments instance: 4x cache watchers and 4x filtering work
 * for identical data.
 */
export const PostCommentsProvider = ({
  children,
  enabled = true,
  postId,
  threadRootPost
}: PostCommentsProviderProps) => {
  const [notRelevantEnabled, setNotRelevantEnabled] = useState(false);
  const comments = useVisiblePostComments(postId, {
    enabled,
    notRelevantEnabled,
    threadRootPost
  });

  const enableNotRelevant = useCallback(() => {
    setNotRelevantEnabled(true);
  }, []);

  return (
    <PostCommentsContext
      value={{
        ...comments,
        commentsEnabled: enabled,
        enableNotRelevant,
        postId
      }}
    >
      {children}
    </PostCommentsContext>
  );
};

export const useOptionalPostComments = (): PostCommentsContextValue | null =>
  use(PostCommentsContext);

export const usePostComments = (): PostCommentsContextValue => {
  const value = use(PostCommentsContext);

  if (!value) {
    throw new Error("usePostComments must be used within PostCommentsProvider");
  }

  return value;
};
