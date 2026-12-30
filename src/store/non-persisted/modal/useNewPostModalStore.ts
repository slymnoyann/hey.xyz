import type { PostFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

export type ComposerInitialTool =
  | "emoji"
  | "gif"
  | "media"
  | "options"
  | "poll"
  | "stock";

interface NewPostModalState {
  commentOn: PostFragment | undefined;
  initialTool: ComposerInitialTool | null;
  /** Destination to preselect. Unlike `modalFeed`, it never changes the draft key. */
  modalDestination: string | undefined;
  modalFeed: string | undefined;
  modalGroup: string | undefined;
  show: boolean;
  consumeInitialTool: () => ComposerInitialTool | null;
  openCommentModal: (post: PostFragment) => void;
  openComposeModal: (options?: {
    destination?: string;
    feed?: string;
    group?: string;
    initialTool?: ComposerInitialTool;
  }) => void;
  setShow: (show: boolean) => void;
}

const { store: newPostModalStore, useStore: useNewPostModalStore } =
  createTrackedStore<NewPostModalState>((set, get) => ({
    commentOn: undefined,
    consumeInitialTool: () => {
      const tool = get().initialTool;

      if (!tool) {
        return null;
      }

      set({ initialTool: null });
      return tool;
    },
    initialTool: null,
    modalDestination: undefined,
    modalFeed: undefined,
    modalGroup: undefined,
    openCommentModal: (post) =>
      set({
        commentOn: post,
        initialTool: null,
        modalDestination: undefined,
        modalFeed: undefined,
        modalGroup: undefined,
        show: true
      }),
    openComposeModal: (options) =>
      set({
        commentOn: undefined,
        initialTool: options?.initialTool ?? null,
        modalDestination: options?.destination,
        modalFeed: options?.feed,
        modalGroup: options?.group,
        show: true
      }),
    setShow: (show) =>
      set((prev) =>
        show
          ? { ...prev, show: true }
          : {
              commentOn: undefined,
              initialTool: null,
              modalDestination: undefined,
              modalFeed: undefined,
              modalGroup: undefined,
              show: false
            }
      ),
    show: false
  }));

export { newPostModalStore, useNewPostModalStore };
