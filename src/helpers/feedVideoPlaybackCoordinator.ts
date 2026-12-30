interface FeedVideoPlaybackController {
  id: symbol;
  pause: () => void;
}

type OverlaySuspendedListener = () => void;

let activeController: FeedVideoPlaybackController | null = null;
let overlaySuspended = false;
const overlaySuspendedListeners = new Set<OverlaySuspendedListener>();

const notifyOverlaySuspendedListeners = (): void => {
  for (const listener of overlaySuspendedListeners) {
    listener();
  }
};

const pauseActiveController = (): void => {
  if (!activeController) {
    return;
  }

  activeController.pause();
  activeController = null;
};

export const isFeedVideoOverlaySuspended = (): boolean => overlaySuspended;

export const setFeedVideoOverlaySuspended = (next: boolean): void => {
  if (overlaySuspended === next) {
    return;
  }

  overlaySuspended = next;

  if (next) {
    pauseActiveController();
  }

  notifyOverlaySuspendedListeners();
};

export const subscribeFeedVideoOverlaySuspended = (
  listener: OverlaySuspendedListener
): (() => void) => {
  overlaySuspendedListeners.add(listener);

  return () => {
    overlaySuspendedListeners.delete(listener);
  };
};

export const claimFeedVideoPlayback = (
  controller: FeedVideoPlaybackController
): boolean => {
  if (overlaySuspended) {
    controller.pause();
    return false;
  }

  if (activeController && activeController.id !== controller.id) {
    activeController.pause();
  }

  activeController = controller;
  return true;
};

export const releaseFeedVideoPlayback = (id: symbol): void => {
  if (activeController?.id === id) {
    activeController = null;
  }
};
