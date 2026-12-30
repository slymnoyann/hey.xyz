interface SchedulerLike {
  yield?: () => Promise<void>;
}

/** 50ms is the Long Task threshold for Interaction to Next Paint (INP). */
export const LONG_TASK_BUDGET_MS = 50;

/**
 * Yields control back to the browser so pending user input and rendering can
 * run before resuming a long async loop. Uses `scheduler.yield()` when
 * supported, falling back to a macrotask `setTimeout(..., 0)`.
 */
export const yieldToMain = (): Promise<void> => {
  const schedulerApi = (globalThis as { scheduler?: SchedulerLike }).scheduler;

  if (schedulerApi && typeof schedulerApi.yield === "function") {
    return schedulerApi.yield();
  }

  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
};
