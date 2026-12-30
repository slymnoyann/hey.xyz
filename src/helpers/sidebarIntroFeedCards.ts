export type SidebarIntroCardKey = "premium";

export interface SidebarIntroFeedItem {
  card: SidebarIntroCardKey;
  id: `feed-sidebar-intro:${SidebarIntroCardKey}`;
  variant: "sidebarIntro";
}

interface SidebarIntroScheduleEntry {
  afterPostCount: number;
  card: SidebarIntroCardKey;
  requiresAccount?: boolean;
}

const SIDEBAR_INTRO_SCHEDULE: readonly SidebarIntroScheduleEntry[] = [
  { afterPostCount: 6, card: "premium", requiresAccount: true }
];

export const isSidebarIntroFeedItem = (
  item: unknown
): item is SidebarIntroFeedItem =>
  typeof item === "object" &&
  item !== null &&
  "variant" in item &&
  (item as SidebarIntroFeedItem).variant === "sidebarIntro";

const buildSidebarIntroFeedItem = (
  card: SidebarIntroCardKey
): SidebarIntroFeedItem => ({
  card,
  id: `feed-sidebar-intro:${card}`,
  variant: "sidebarIntro"
});

interface InjectSidebarIntroCardsIntoFeedOptions<T> {
  enabled: boolean;
  hasCurrentAccount: boolean;
  isPostLikeItem: (item: T) => boolean;
}

export const injectSidebarIntroCardsIntoFeed = <T extends { id: string }>(
  items: readonly T[],
  options: InjectSidebarIntroCardsIntoFeedOptions<T>
): Array<T | SidebarIntroFeedItem> => {
  if (!options.enabled || items.length === 0) {
    return [...items];
  }

  const scheduled = SIDEBAR_INTRO_SCHEDULE.filter(
    (entry) => !entry.requiresAccount || options.hasCurrentAccount
  );

  let postCount = 0;
  let nextScheduleIndex = 0;
  const result: Array<T | SidebarIntroFeedItem> = [];

  for (const item of items) {
    result.push(item);

    if (!options.isPostLikeItem(item)) {
      continue;
    }

    postCount += 1;

    while (
      nextScheduleIndex < scheduled.length &&
      postCount === scheduled[nextScheduleIndex]?.afterPostCount
    ) {
      const { card } = scheduled[nextScheduleIndex];
      result.push(buildSidebarIntroFeedItem(card));
      nextScheduleIndex += 1;
    }
  }

  return result;
};
