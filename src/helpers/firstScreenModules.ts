/**
 * Lazy parts of the first screen that are already here when React first
 * renders (`waitForServerViewRoute`). `React.lazy` suspends for a turn even on
 * a settled promise, and React then holds the reveal back a few hundred
 * milliseconds per nesting level. A module handed over synchronously renders
 * with its parent instead.
 */
type FirstScreenModule =
  | "AccountMediaGrid"
  | "AccountProfileFeeds"
  | "BottomNavigation"
  | "CommentFeed"
  | "DiscussionFeedThread"
  | "FollowActions"
  | "FollowUnfollowButton"
  | "GroupFeed"
  | "HomeHighlights"
  | "HomePinnedAllPosts"
  | "HomeTimeline"
  | "LinkPreviewCard"
  | "PostActions";

const modules = new Map<FirstScreenModule, unknown>();

export const keepFirstScreenModule = async (
  name: FirstScreenModule,
  load: Promise<unknown>
): Promise<void> => {
  modules.set(name, await load);
};

/**
 * Answers `then` before returning. The answer is chainable: the build wraps
 * every `lazy()` (the SSR lazy registry) and hands React `load().then(...)`.
 */
const settledNow = <T>(value: T): Promise<T> =>
  ({
    // biome-ignore lint/suspicious/noThenProperty: a synchronous thenable is the point
    then: <R>(onLoaded: (value: T) => R) => settledNow(onLoaded(value))
  }) as unknown as Promise<T>;

/** For `lazy()`: the kept module at once, otherwise the usual import. */
export const firstScreenModule = <T>(
  name: FirstScreenModule,
  load: () => Promise<T>
): Promise<T> =>
  modules.has(name) ? settledNow(modules.get(name) as T) : load();
