/** How this document was opened; undefined where the browser does not say. */
export const readNavigationType = ():
  | PerformanceNavigationTiming["type"]
  | undefined =>
  typeof performance === "undefined"
    ? undefined
    : (
        performance.getEntriesByType("navigation")[0] as
          | PerformanceNavigationTiming
          | undefined
      )?.type;

export const isHardReload = (): boolean => readNavigationType() === "reload";
