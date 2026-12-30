import {
  type FirstStepKey,
  markFirstStepDone,
  readFirstSteps
} from "@/helpers/firstSteps";
import { accountStore } from "@/store/persisted/useAccountStore";

/** Call when the action really succeeded, not when its page was opened. */
export const markCurrentAccountFirstStep = (step: FirstStepKey): void => {
  const address = accountStore.getState().currentAccount?.address;

  if (address) {
    markFirstStepDone(address, step);
  }
};

/** A new member who has not published yet. False once the first post is in. */
export const isAwaitingFirstPost = (): boolean => {
  const address = accountStore.getState().currentAccount?.address;
  const state = address ? readFirstSteps(address) : null;

  return Boolean(state && !state.done.includes("firstPost"));
};
