import type { AnyNotificationFragment } from "@/types/notifications";

export const getReactionNotificationLatestTimestamp = (
  notification: Extract<
    AnyNotificationFragment,
    { __typename?: "ReactionNotification" }
  >
): string | null => {
  let latest: string | null = null;
  let latestTime = Number.NEGATIVE_INFINITY;

  for (const entry of notification.reactions ?? []) {
    for (const reaction of entry.reactions ?? []) {
      const time = new Date(reaction.reactedAt).getTime();

      if (!Number.isFinite(time) || time <= latestTime) {
        continue;
      }

      latestTime = time;
      latest = reaction.reactedAt;
    }
  }

  return latest;
};
