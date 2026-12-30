import { createTrackedStore } from "@/store/createTrackedStore";

interface PostManualTranslationState {
  requestVersionByPostId: Record<string, number>;
  translationByPostId: Record<string, string>;
  pendingByPostId: Record<string, boolean>;
  showOriginalByPostId: Record<string, boolean>;
  applyTranslation: (postId: string, translatedContent: string) => void;
  failTranslation: (postId: string) => void;
  requestTranslation: (postId: string) => void;
  setShowOriginal: (postId: string, showOriginal: boolean) => void;
}

const {
  store: postManualTranslationStore,
  useStore: usePostManualTranslationStore
} = createTrackedStore<PostManualTranslationState>((set) => ({
  applyTranslation: (postId, translatedContent) => {
    set((state) => ({
      pendingByPostId: {
        ...state.pendingByPostId,
        [postId]: false
      },
      requestVersionByPostId: {
        ...state.requestVersionByPostId,
        [postId]: (state.requestVersionByPostId[postId] ?? 0) + 1
      },
      showOriginalByPostId: {
        ...state.showOriginalByPostId,
        [postId]: false
      },
      translationByPostId: {
        ...state.translationByPostId,
        [postId]: translatedContent
      }
    }));
  },
  failTranslation: (postId) => {
    set((state) => ({
      pendingByPostId: {
        ...state.pendingByPostId,
        [postId]: false
      },
      requestVersionByPostId: {
        ...state.requestVersionByPostId,
        [postId]: (state.requestVersionByPostId[postId] ?? 0) + 1
      }
    }));
  },
  pendingByPostId: {},
  requestTranslation: (postId) => {
    set((state) => ({
      pendingByPostId: {
        ...state.pendingByPostId,
        [postId]: true
      },
      requestVersionByPostId: {
        ...state.requestVersionByPostId,
        [postId]: (state.requestVersionByPostId[postId] ?? 0) + 1
      }
    }));
  },
  requestVersionByPostId: {},
  setShowOriginal: (postId, showOriginal) => {
    set((state) => ({
      showOriginalByPostId: {
        ...state.showOriginalByPostId,
        [postId]: showOriginal
      }
    }));
  },
  showOriginalByPostId: {},
  translationByPostId: {}
}));

export { postManualTranslationStore, usePostManualTranslationStore };

export const usePostManualTranslationRequestVersion = (
  postId: string
): number => {
  const { requestVersionByPostId } = usePostManualTranslationStore();

  return requestVersionByPostId[postId] ?? 0;
};

export const usePostManualTranslationContent = (
  postId: string
): string | undefined => {
  const { translationByPostId } = usePostManualTranslationStore();

  return translationByPostId[postId];
};

export const usePostManualTranslationPending = (postId: string): boolean => {
  const { pendingByPostId } = usePostManualTranslationStore();

  return pendingByPostId[postId] ?? false;
};

export const usePostShowOriginal = (postId: string): boolean => {
  const { showOriginalByPostId } = usePostManualTranslationStore();

  return showOriginalByPostId[postId] ?? false;
};
