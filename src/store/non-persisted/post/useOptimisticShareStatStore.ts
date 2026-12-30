import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  commentBaselines: Record<string, number>;
  commentDeltas: Record<string, number>;
  quoteBaselines: Record<string, number>;
  quoteDeltas: Record<string, number>;
  repostBaselines: Record<string, number>;
  repostDeltas: Record<string, number>;
  bumpOptimisticComment: (postId: string, baselineComments: number) => void;
  bumpOptimisticQuote: (postId: string, baselineQuotes: number) => void;
  bumpOptimisticRepost: (postId: string, baselineReposts: number) => void;
  clearOptimisticComment: (postId: string) => void;
  clearOptimisticQuote: (postId: string) => void;
  clearOptimisticRepost: (postId: string) => void;
  revertOptimisticComment: (postId: string) => void;
  revertOptimisticQuote: (postId: string) => void;
  revertOptimisticRepost: (postId: string) => void;
  adjustOptimisticRepostDelta: (
    postId: string,
    delta: number,
    baselineReposts?: number
  ) => void;
}

const adjustDelta = (
  deltas: Record<string, number>,
  postId: string,
  delta: number
): Record<string, number> => {
  const next = Math.max(0, (deltas[postId] ?? 0) + delta);

  if (next === 0) {
    if (!(postId in deltas)) {
      return deltas;
    }

    const { [postId]: _removed, ...rest } = deltas;
    return rest;
  }

  return { ...deltas, [postId]: next };
};

const adjustRepostDelta = (
  deltas: Record<string, number>,
  postId: string,
  delta: number
): Record<string, number> => {
  const next = (deltas[postId] ?? 0) + delta;

  if (next === 0) {
    if (!(postId in deltas)) {
      return deltas;
    }

    const { [postId]: _removed, ...rest } = deltas;
    return rest;
  }

  return { ...deltas, [postId]: next };
};

const clearDeltaAndBaseline = (
  deltas: Record<string, number>,
  baselines: Record<string, number>,
  postId: string
): { baselines: Record<string, number>; deltas: Record<string, number> } => {
  const hasDelta = postId in deltas;
  const hasBaseline = postId in baselines;

  if (!hasDelta && !hasBaseline) {
    return { baselines, deltas };
  }

  const nextDeltas = hasDelta
    ? (({ [postId]: _removed, ...rest }) => rest)(deltas)
    : deltas;
  const nextBaselines = hasBaseline
    ? (({ [postId]: _removed, ...rest }) => rest)(baselines)
    : baselines;

  return { baselines: nextBaselines, deltas: nextDeltas };
};

const {
  store: optimisticShareStatStore,
  useStore: useOptimisticShareStatStore
} = createTrackedStore<State>((set) => ({
  adjustOptimisticRepostDelta: (postId, delta, baselineReposts) => {
    set((state) => ({
      repostBaselines:
        baselineReposts !== undefined && !(postId in state.repostBaselines)
          ? { ...state.repostBaselines, [postId]: baselineReposts }
          : state.repostBaselines,
      repostDeltas: adjustRepostDelta(state.repostDeltas, postId, delta)
    }));
  },
  bumpOptimisticComment: (postId, baselineComments) => {
    set((state) => ({
      commentBaselines: {
        ...state.commentBaselines,
        [postId]: baselineComments
      },
      commentDeltas: adjustDelta(state.commentDeltas, postId, 1)
    }));
  },
  bumpOptimisticQuote: (postId, baselineQuotes) => {
    set((state) => ({
      quoteBaselines: {
        ...state.quoteBaselines,
        [postId]: baselineQuotes
      },
      quoteDeltas: adjustDelta(state.quoteDeltas, postId, 1)
    }));
  },
  bumpOptimisticRepost: (postId, baselineReposts) => {
    set((state) => ({
      repostBaselines: {
        ...state.repostBaselines,
        [postId]: baselineReposts
      },
      repostDeltas: adjustRepostDelta(state.repostDeltas, postId, 1)
    }));
  },
  clearOptimisticComment: (postId) => {
    set((state) => {
      const next = clearDeltaAndBaseline(
        state.commentDeltas,
        state.commentBaselines,
        postId
      );

      if (
        next.deltas === state.commentDeltas &&
        next.baselines === state.commentBaselines
      ) {
        return state;
      }

      return {
        commentBaselines: next.baselines,
        commentDeltas: next.deltas
      };
    });
  },
  clearOptimisticQuote: (postId) => {
    set((state) => {
      const next = clearDeltaAndBaseline(
        state.quoteDeltas,
        state.quoteBaselines,
        postId
      );

      if (
        next.deltas === state.quoteDeltas &&
        next.baselines === state.quoteBaselines
      ) {
        return state;
      }

      return {
        quoteBaselines: next.baselines,
        quoteDeltas: next.deltas
      };
    });
  },
  clearOptimisticRepost: (postId) => {
    set((state) => {
      const next = clearDeltaAndBaseline(
        state.repostDeltas,
        state.repostBaselines,
        postId
      );

      if (
        next.deltas === state.repostDeltas &&
        next.baselines === state.repostBaselines
      ) {
        return state;
      }

      return {
        repostBaselines: next.baselines,
        repostDeltas: next.deltas
      };
    });
  },
  commentBaselines: {},
  commentDeltas: {},
  quoteBaselines: {},
  quoteDeltas: {},
  repostBaselines: {},
  repostDeltas: {},
  revertOptimisticComment: (postId) => {
    set((state) => {
      const { [postId]: _baseline, ...commentBaselines } =
        state.commentBaselines;

      return {
        commentBaselines,
        commentDeltas: adjustDelta(state.commentDeltas, postId, -1)
      };
    });
  },
  revertOptimisticQuote: (postId) => {
    set((state) => {
      const nextDeltas = adjustDelta(state.quoteDeltas, postId, -1);
      if (!(postId in nextDeltas)) {
        const { [postId]: _baseline, ...quoteBaselines } = state.quoteBaselines;
        return { quoteBaselines, quoteDeltas: nextDeltas };
      }

      return { quoteDeltas: nextDeltas };
    });
  },
  revertOptimisticRepost: (postId) => {
    set((state) => {
      const nextDeltas = adjustRepostDelta(state.repostDeltas, postId, -1);
      if (!(postId in nextDeltas)) {
        const { [postId]: _baseline, ...repostBaselines } =
          state.repostBaselines;
        return { repostBaselines, repostDeltas: nextDeltas };
      }

      return { repostDeltas: nextDeltas };
    });
  }
}));

export { optimisticShareStatStore, useOptimisticShareStatStore };
