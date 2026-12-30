import type { PostFragment, QuoteEmbedPostFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

export const DEFAULT_COMPOSER_KEY = "hey:composer-draft:compose:root";

export type ComposerQuotedPost = PostFragment | QuoteEmbedPostFragment;

interface State {
  composerResetSignal: number;
  composerResetSignalsByKey: Record<string, number>;
  contentByComposerKey: Record<string, string>;
  postContent: string;
  quotedPost?: ComposerQuotedPost;
  editingPost?: PostFragment;
  requestComposerReset: (composerKey?: string) => void;
  setPostContent: (postContent: string, composerKey?: string) => void;
  setQuotedPost: (quotedPost?: ComposerQuotedPost) => void;
  setEditingPost: (editingPost?: PostFragment) => void;
}

const { store: postStore, useStore: usePostStore } = createTrackedStore<State>(
  (set) => ({
    composerResetSignal: 0,
    composerResetSignalsByKey: {},
    contentByComposerKey: {},
    editingPost: undefined,
    postContent: "",
    quotedPost: undefined,
    requestComposerReset: (composerKey) =>
      set((state) =>
        composerKey
          ? {
              composerResetSignalsByKey: {
                ...state.composerResetSignalsByKey,
                [composerKey]:
                  (state.composerResetSignalsByKey[composerKey] ?? 0) + 1
              }
            }
          : {
              composerResetSignal: state.composerResetSignal + 1
            }
      ),
    setEditingPost: (editingPost) => set(() => ({ editingPost })),
    setPostContent: (postContent, composerKey = DEFAULT_COMPOSER_KEY) =>
      set((state) => {
        const nextContentByComposerKey = { ...state.contentByComposerKey };

        if (postContent) {
          nextContentByComposerKey[composerKey] = postContent;
        } else {
          delete nextContentByComposerKey[composerKey];
        }

        return {
          contentByComposerKey: nextContentByComposerKey,
          postContent:
            composerKey === DEFAULT_COMPOSER_KEY
              ? postContent
              : state.postContent
        };
      }),
    setQuotedPost: (quotedPost) => set(() => ({ quotedPost }))
  })
);

export { postStore, usePostStore };
