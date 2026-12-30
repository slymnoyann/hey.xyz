import { flushSync } from "react-dom";
import { waitForTransitionFinished } from "@/helpers/navigation/navigationLifecycle";
import { shouldUseSharedElementMorph } from "@/helpers/navigation/sharedElementMorph";
import { groupLinkStore } from "@/store/non-persisted/navigation/useGroupLinkStore";

export interface GroupNavigationTarget {
  address?: string;
  metadata?: {
    coverPicture?: string | null;
    icon?: string | null;
    name?: string | null;
    picture?: string | null;
  } | null;
}

export const groupViewTransitionName = (address: string): string =>
  `group-${address.toLowerCase()}`;

export const prepareGroupFeedViewTransition = (address: string): void => {
  if (!shouldUseSharedElementMorph() || !address) {
    return;
  }

  const id = address.toLowerCase();

  flushSync(() => {
    groupLinkStore.setState({ viewTransitionGroupAddress: id });
  });
};

export const releaseGroupFeedViewTransition = (address: string): void => {
  const id = address.toLowerCase();

  if (groupLinkStore.getState().viewTransitionGroupAddress !== id) {
    return;
  }

  void waitForTransitionFinished().finally(() => {
    if (groupLinkStore.getState().viewTransitionGroupAddress === id) {
      groupLinkStore.setState({ viewTransitionGroupAddress: null });
    }
  });
};
