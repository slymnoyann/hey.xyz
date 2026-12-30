import type { ReactionNotificationFragment } from "@/indexer/generated";

type ReactionAccountEntry = ReactionNotificationFragment["reactions"][number];

const getReactionTime = (reactedAt: unknown): number => {
  const time = new Date(String(reactedAt ?? "")).getTime();
  return Number.isFinite(time) ? time : Number.NEGATIVE_INFINITY;
};

const normalizeReaction = (reaction: unknown): "downvote" | "upvote" | null => {
  const normalized = String(reaction ?? "")
    .trim()
    .toUpperCase();

  if (normalized === "UPVOTE") {
    return "upvote";
  }

  if (normalized === "DOWNVOTE") {
    return "downvote";
  }

  return null;
};

/**
 * Exclusive reaction: the latest type wins. The API can keep an older downvote
 * in the same entry, so an account only counts as a like when its newest
 * reaction is an upvote — ties go to the like.
 */
export const selectUpvotedReactionAccounts = (
  notification: Pick<ReactionNotificationFragment, "reactions">
): ReactionAccountEntry[] => {
  const upvoted: ReactionAccountEntry[] = [];

  for (const entry of notification.reactions ?? []) {
    let latestUpvoteTime = Number.NEGATIVE_INFINITY;
    let latestDownvoteTime = Number.NEGATIVE_INFINITY;

    for (const reaction of entry.reactions ?? []) {
      const type = normalizeReaction(reaction.reaction);
      const time = getReactionTime(reaction.reactedAt);

      if (type === "upvote") {
        latestUpvoteTime = Math.max(latestUpvoteTime, time);
        continue;
      }

      if (type === "downvote") {
        latestDownvoteTime = Math.max(latestDownvoteTime, time);
      }
    }

    if (
      latestUpvoteTime > Number.NEGATIVE_INFINITY &&
      latestUpvoteTime >= latestDownvoteTime
    ) {
      upvoted.push(entry);
    }
  }

  return upvoted;
};
