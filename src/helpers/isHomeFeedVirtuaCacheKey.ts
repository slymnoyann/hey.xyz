export const isHomeFeedVirtuaCacheKey = (
  virtuaCacheKey: string | undefined
): boolean =>
  Boolean(
    virtuaCacheKey?.startsWith("home-feed-") ||
      virtuaCacheKey?.startsWith("window-feed:home")
  );
