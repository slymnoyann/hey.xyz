import type { HomeFeedType } from "@/data/enums";

type CrossTabMessage =
  | {
      type: "soft-refresh";
      tab: HomeFeedType;
      preserveScroll?: boolean;
    }
  | {
      type: "new-items";
      tab: HomeFeedType;
      count: number;
      capped: boolean;
      postIds: string[];
    }
  | { type: "highlight-new-items"; tab: HomeFeedType; postIds: string[] }
  | { type: "clear-highlights"; tab: HomeFeedType };

const CHANNEL_NAME = "hey:home-feed";

const getChannel = (): BroadcastChannel | null => {
  if (typeof BroadcastChannel === "undefined") {
    return null;
  }
  try {
    return new BroadcastChannel(CHANNEL_NAME);
  } catch {
    return null;
  }
};

const channel = getChannel();

const subscribers = new Set<(message: CrossTabMessage) => void>();
let suppressedDepth = 0;

channel?.addEventListener("message", (event) => {
  const message = event.data as CrossTabMessage | undefined;
  if (
    !message ||
    typeof message !== "object" ||
    typeof message.type !== "string"
  ) {
    return;
  }
  suppressedDepth += 1;
  try {
    for (const sub of subscribers) {
      try {
        sub(message);
      } catch {
        //
      }
    }
  } finally {
    suppressedDepth -= 1;
  }
});

export const subscribeCrossTabFeed = (
  cb: (message: CrossTabMessage) => void
): (() => void) => {
  subscribers.add(cb);
  return () => {
    subscribers.delete(cb);
  };
};

export const broadcastCrossTabFeed = (message: CrossTabMessage): void => {
  if (suppressedDepth > 0) {
    return;
  }
  channel?.postMessage(message);
};

export type { CrossTabMessage };
