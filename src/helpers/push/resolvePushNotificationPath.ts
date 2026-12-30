import { getGroupPath } from "@/helpers/groupSlugs";

interface PushNotificationData {
  actorAddress?: string;
  groupAddress?: string;
  kind?: string;
  notificationStableID?: string;
  postId?: string;
  typename?: string;
}

const asString = (value: unknown): string | undefined => {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

/** Normalize FCM data payload (supports nested `data.*` and snake_case). */
export const normalizePushNotificationData = (
  raw: Record<string, unknown> | null | undefined
): PushNotificationData => {
  if (!raw) {
    return {};
  }

  const nested =
    raw.data && typeof raw.data === "object"
      ? (raw.data as Record<string, unknown>)
      : null;

  const read = (...keys: string[]): string | undefined => {
    for (const key of keys) {
      const fromRoot = asString(raw[key]);
      if (fromRoot) {
        return fromRoot;
      }

      if (nested) {
        const fromNested = asString(nested[key]);
        if (fromNested) {
          return fromNested;
        }
      }
    }

    return undefined;
  };

  return {
    actorAddress: read("actorAddress", "actor_address"),
    groupAddress: read("groupAddress", "group_address"),
    kind: read("kind"),
    notificationStableID: read(
      "notificationStableID",
      "notification_stable_id"
    ),
    postId: read("postId", "post_id"),
    typename: read("typename")
  };
};

/** Deep-link path for a push payload (mirrors iOS navigation rules). */
export const resolvePushNotificationPath = (
  raw: Record<string, unknown> | null | undefined
): string => {
  const data = normalizePushNotificationData(raw);

  if (data.kind === "tokenDistributed") {
    return "/wallet";
  }

  if (data.kind === "stockLoan") {
    return "/stock";
  }

  if (data.postId) {
    return `/posts/${data.postId}`;
  }

  if (data.groupAddress) {
    return getGroupPath(data.groupAddress);
  }

  if (data.actorAddress) {
    return `/account/${data.actorAddress}`;
  }

  return "/notifications";
};
