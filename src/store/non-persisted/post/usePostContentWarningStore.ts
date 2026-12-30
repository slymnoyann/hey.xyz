import type { ContentWarning } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  contentWarning: ContentWarning | null;
  setContentWarning: (contentWarning: ContentWarning | null) => void;
}

const { useStore: usePostContentWarningStore } = createTrackedStore<State>(
  (set) => ({
    contentWarning: null,
    setContentWarning: (contentWarning) => set(() => ({ contentWarning }))
  })
);

export { usePostContentWarningStore };
