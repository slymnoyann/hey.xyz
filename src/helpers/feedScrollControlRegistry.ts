type FeedScrollResetHandler = () => void;

const feedScrollResetHandlers = new Map<string, FeedScrollResetHandler>();

export const registerFeedScrollResetHandler = (
  virtuaCacheKey: string,
  handler: FeedScrollResetHandler
): (() => void) => {
  feedScrollResetHandlers.set(virtuaCacheKey, handler);

  return () => {
    if (feedScrollResetHandlers.get(virtuaCacheKey) === handler) {
      feedScrollResetHandlers.delete(virtuaCacheKey);
    }
  };
};

export const runFeedScrollResetHandler = (virtuaCacheKey: string): void => {
  feedScrollResetHandlers.get(virtuaCacheKey)?.();
};
