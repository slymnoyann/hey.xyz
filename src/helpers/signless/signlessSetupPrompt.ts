import { createTrackedStore } from "@/store/createTrackedStore";

/**
 * Silent posting (signless) is set up when the reader first does something
 * that needs a wallet signature, not when they sign in. The app shell keeps
 * this readiness current; the Apollo `signlessSetupLink` asks for the setup
 * dialog when an action comes back as a transaction to sign.
 */

export type SignlessSetupOutcome = "dismissed" | "enabled";

interface SignlessReadiness {
  accountAddress?: string;
  /** Only the account owner can add the session key and enable signless. */
  canEnable: boolean;
  /** Lens signless is on but this browser's session key is not registered. */
  isRepair: boolean;
  /** `null` while the health check runs; nothing is offered until it ends. */
  isReady: boolean | null;
}

interface SignlessSetupState {
  readiness: SignlessReadiness;
  request: null | {
    accountAddress: string;
    isRepair: boolean;
  };
}

const NOT_SIGNED_IN: SignlessReadiness = {
  canEnable: false,
  isReady: null,
  isRepair: false
};

const { store, useStore: useSignlessSetupStore } =
  createTrackedStore<SignlessSetupState>(() => ({
    readiness: NOT_SIGNED_IN,
    request: null
  }));

let pending: null | {
  promise: Promise<SignlessSetupOutcome>;
  resolve: (outcome: SignlessSetupOutcome) => void;
} = null;

export const setSignlessReadiness = (readiness: SignlessReadiness): void => {
  const current = store.getState();

  // Signing out or switching accounts ends a setup that was asked for.
  if (
    current.request &&
    current.request.accountAddress.toLowerCase() !==
      readiness.accountAddress?.toLowerCase()
  ) {
    settleSignlessSetup("dismissed");
  }

  store.setState({ readiness });
};

export const shouldOfferSignlessSetup = (): boolean => {
  const { readiness } = store.getState();

  return (
    Boolean(readiness.accountAddress) &&
    readiness.canEnable &&
    readiness.isReady === false
  );
};

/**
 * Open the setup dialog and wait for the reader: "enabled" once silent
 * posting works, "dismissed" if they chose to sign with the wallet this time.
 * Concurrent actions share one dialog.
 */
export const requestSignlessSetup = (options?: {
  /** Force the repair copy: the key is known to be missing or unregistered. */
  isRepair?: boolean;
}): Promise<SignlessSetupOutcome> => {
  if (pending) {
    return pending.promise;
  }

  const { readiness } = store.getState();

  if (!readiness.accountAddress) {
    return Promise.resolve("dismissed");
  }

  const { promise, resolve } = Promise.withResolvers<SignlessSetupOutcome>();

  pending = { promise, resolve };
  store.setState({
    request: {
      accountAddress: readiness.accountAddress,
      isRepair: options?.isRepair ?? readiness.isRepair
    }
  });

  return promise;
};

/**
 * Open the repair dialog for an action that failed because this browser's
 * silent posting key is missing or no longer registered. Returns false when
 * the signed-in reader cannot fix it here (not the account owner, or not
 * signed in), so the caller still explains the failure.
 */
export const offerSignlessRepair = (): boolean => {
  const { readiness } = store.getState();

  if (!(readiness.accountAddress && readiness.canEnable)) {
    return false;
  }

  void requestSignlessSetup({ isRepair: true });
  return true;
};

export const settleSignlessSetup = (outcome: SignlessSetupOutcome): void => {
  const current = pending;
  pending = null;
  store.setState({ request: null });

  if (outcome === "enabled") {
    store.setState(({ readiness }) => ({
      readiness: { ...readiness, isReady: true, isRepair: false }
    }));
  }

  current?.resolve(outcome);
};

export { useSignlessSetupStore };
