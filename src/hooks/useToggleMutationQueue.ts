import { useCallback, useEffect, useRef, useState } from "react";

interface ToggleTask<TServerState> {
  nextState: TServerState;
  reject: (error: unknown) => void;
  resolve: (serverState: TServerState) => void;
}

interface ToggleTaskQueue<TServerState> {
  activeTask: ToggleTask<TServerState> | null;
  queuedTask: ToggleTask<TServerState> | null;
}

const createToggleAbortError = (): Error => {
  const error = new Error("Aborted");
  error.name = "AbortError";
  return error;
};

export const isToggleAbortError = (error: unknown): boolean =>
  error instanceof Error && error.name === "AbortError";

interface UseToggleMutationQueueOptions<TServerState> {
  initialState: TServerState;
  onSuccess: (finalState: TServerState) => void;
  runMutation: (
    previousState: TServerState,
    nextState: TServerState
  ) => Promise<TServerState>;
}

/**
 * Bluesky-style toggle queue: at most one in-flight mutation and one queued
 * intent. Rapid clicks coalesce to the latest desired state without aborting
 * the active network call mid-flight.
 */
export const useToggleMutationQueue = <TServerState>({
  initialState,
  onSuccess,
  runMutation
}: UseToggleMutationQueueOptions<TServerState>): ((
  nextState: TServerState
) => Promise<TServerState>) => {
  const [queue] = useState<ToggleTaskQueue<TServerState>>(() => ({
    activeTask: null,
    queuedTask: null
  }));

  const processQueue = async (): Promise<void> => {
    if (queue.activeTask) {
      return;
    }

    let confirmedState = initialState;

    try {
      while (queue.queuedTask) {
        const previousTask = queue.activeTask;
        const nextTask = queue.queuedTask;
        queue.activeTask = nextTask;
        queue.queuedTask = null;

        if (
          previousTask &&
          Object.is(previousTask.nextState, nextTask.nextState)
        ) {
          // Already at this state from the prior task — coalesce.
          nextTask.resolve(confirmedState);
          continue;
        }

        try {
          confirmedState = await runMutation(
            confirmedState,
            nextTask.nextState
          );
          nextTask.resolve(confirmedState);
        } catch (error) {
          nextTask.reject(error);
        }
      }
    } finally {
      onSuccess(confirmedState);
      queue.activeTask = null;
      queue.queuedTask = null;
    }
  };

  const queueToggle = (nextState: TServerState): Promise<TServerState> =>
    new Promise<TServerState>((resolve, reject) => {
      if (queue.queuedTask) {
        queue.queuedTask.reject(createToggleAbortError());
      }

      queue.queuedTask = { nextState, reject, resolve };
      void processQueue();
    });

  const queueToggleRef = useRef(queueToggle);

  useEffect(() => {
    queueToggleRef.current = queueToggle;
  });

  return useCallback((nextState: TServerState): Promise<TServerState> => {
    return queueToggleRef.current(nextState);
  }, []);
};
