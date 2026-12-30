type CrossTabNotificationMessage =
  | { type: "indicator-refresh" }
  | {
      type: "mark-all-read";
      address: string;
      notificationIds?: string[];
      timestamp: string;
    }
  | { type: "mark-read"; address: string; notificationId: string }
  | { type: "seen"; address: string; timestamp: string };

const CHANNEL_NAME = "hey:notifications";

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

const subscribers = new Set<(message: CrossTabNotificationMessage) => void>();
let suppressedDepth = 0;

channel?.addEventListener("message", (event) => {
  const message = event.data as CrossTabNotificationMessage | undefined;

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

export const subscribeCrossTabNotification = (
  cb: (message: CrossTabNotificationMessage) => void
): (() => void) => {
  subscribers.add(cb);

  return () => {
    subscribers.delete(cb);
  };
};

export const broadcastCrossTabNotification = (
  message: CrossTabNotificationMessage
): void => {
  if (suppressedDepth > 0) {
    return;
  }

  channel?.postMessage(message);
};

export type { CrossTabNotificationMessage };
