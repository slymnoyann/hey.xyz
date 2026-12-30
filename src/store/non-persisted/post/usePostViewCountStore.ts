import { readServerViewSeededViewCounts } from "@/helpers/serverViewSeed";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  counts: Record<string, number>;
  fetchedAt: Record<string, number>;
  ensureMinimumCount: (postId: string, minimum: number) => void;
  setCounts: (counts: Record<string, number>) => void;
}

const initialCounts = readServerViewSeededViewCounts();
const initialFetchedAt: Record<string, number> = {};
if (Object.keys(initialCounts).length > 0) {
  const now = Date.now();
  for (const postId of Object.keys(initialCounts)) {
    initialFetchedAt[postId] = now;
  }
}

const { store: postViewCountStore, useStore: usePostViewCountStore } =
  createTrackedStore<State>((set, get) => ({
    counts: initialCounts,
    ensureMinimumCount: (postId, minimum) => {
      if (!postId || minimum < 1) {
        return;
      }

      const current = get().counts[postId] ?? 0;

      if (current >= minimum) {
        return;
      }

      set({
        counts: {
          ...get().counts,
          [postId]: minimum
        }
      });
    },
    fetchedAt: initialFetchedAt,
    setCounts: (counts) => {
      const nextCounts = { ...get().counts };
      const nextFetchedAt = { ...get().fetchedAt };
      const now = Date.now();

      for (const [postId, viewCount] of Object.entries(counts)) {
        const current = nextCounts[postId] ?? 0;
        // Views only grow; a late response must not lower the badge.
        nextCounts[postId] = Math.max(current, viewCount);
        nextFetchedAt[postId] = now;
      }

      set({ counts: nextCounts, fetchedAt: nextFetchedAt });
    }
  }));

export { postViewCountStore, usePostViewCountStore };
