import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useState
} from "react";
import {
  type PostExclusiveReactionsController,
  usePostExclusiveReactionsController
} from "@/hooks/usePostExclusiveReactionsController";
import type { PostFragment } from "@/indexer/generated";

interface PostExclusiveReactionContextValue
  extends PostExclusiveReactionsController {}

const PostExclusiveReactionContext =
  createContext<PostExclusiveReactionContextValue | null>(null);

interface PostExclusiveReactionProviderProps {
  children: ReactNode;
  post: PostFragment;
}

export const PostExclusiveReactionProvider = ({
  children,
  post
}: PostExclusiveReactionProviderProps) => {
  const [upvoteOverride, setUpvoteOverride] = useState<boolean | null>(null);

  const setOverride = useCallback((isActive: boolean) => {
    setUpvoteOverride(isActive);
  }, []);

  const resetOverrides = useCallback(() => {
    setUpvoteOverride(null);
  }, []);

  const controller = usePostExclusiveReactionsController(post, {
    resetOverrides,
    setOverride,
    upvoteOverride
  });

  return (
    <PostExclusiveReactionContext.Provider value={controller}>
      {children}
    </PostExclusiveReactionContext.Provider>
  );
};

const usePostExclusiveReactions = (): PostExclusiveReactionsController => {
  const context = useContext(PostExclusiveReactionContext);
  if (!context) {
    throw new Error(
      "usePostExclusiveReactions must be used within PostExclusiveReactionProvider"
    );
  }

  return context;
};

export const usePostReactionAction = () => {
  const { like, toggleReaction } = usePostExclusiveReactions();

  return {
    handleToggle: toggleReaction,
    hasReacted: like.hasReacted,
    reactions: like.count,
    reactionsPending: like.countPending
  };
};
