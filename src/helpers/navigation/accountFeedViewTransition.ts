import { flushSync } from "react-dom";
import { waitForTransitionFinished } from "@/helpers/navigation/navigationLifecycle";
import { shouldUseSharedElementMorph } from "@/helpers/navigation/sharedElementMorph";
import { accountLinkStore } from "@/store/non-persisted/navigation/useAccountLinkStore";

export const accountViewTransitionName = (address: string): string =>
  `account-${address.toLowerCase()}`;

export const prepareAccountFeedViewTransition = (address: string): void => {
  if (!shouldUseSharedElementMorph() || !address) {
    return;
  }

  const id = address.toLowerCase();

  flushSync(() => {
    accountLinkStore.setState({ viewTransitionAccountId: id });
  });
};

export const releaseAccountFeedViewTransition = (address: string): void => {
  const id = address.toLowerCase();

  if (accountLinkStore.getState().viewTransitionAccountId !== id) {
    return;
  }

  void waitForTransitionFinished().finally(() => {
    if (accountLinkStore.getState().viewTransitionAccountId === id) {
      accountLinkStore.setState({ viewTransitionAccountId: null });
    }
  });
};
