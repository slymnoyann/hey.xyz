import type { Address } from "viem";
import isSessionKeyAccountManager from "@/helpers/signless/isSessionKeyAccountManager";
import {
  getSignlessSession,
  type SignlessSessionRecord
} from "@/helpers/signless/signlessSessionStore";

interface SignlessSessionHealth {
  hasLocalSession: boolean;
  isManagerRegistered: boolean;
  signerAddress?: Address;
}

class SignlessSessionUnhealthyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SignlessSessionUnhealthyError";
  }
}

/**
 * The Layout health check re-runs whenever the `Me` query settles, and a
 * cancelled run has already sent its request; a normal load paid for the same
 * network-only `accountManagers` read twice within half a second. The status
 * check (only) reuses an in-flight or recent answer for the same signer.
 * `recheckHealth` clears it, and transaction paths call
 * `assertSignlessSessionHealthy`, which always asks the network.
 */
const HEALTH_CHECK_REUSE_MS = 30_000;
const recentManagerChecks = new Map<
  string,
  { at: number; promise: Promise<boolean> }
>();

const readManagerRegistration = (signerAddress: Address): Promise<boolean> => {
  const key = signerAddress.toLowerCase();
  const recent = recentManagerChecks.get(key);

  if (recent && Date.now() - recent.at < HEALTH_CHECK_REUSE_MS) {
    return recent.promise;
  }

  const promise = isSessionKeyAccountManager(signerAddress);
  recentManagerChecks.set(key, { at: Date.now(), promise });

  promise.catch(() => {
    if (recentManagerChecks.get(key)?.promise === promise) {
      recentManagerChecks.delete(key);
    }
  });

  return promise;
};

const SIGNLESS_RECHECK_EVENT = "hey:signless-recheck";

/**
 * Ask the app shell to re-run the signless health check. When a transaction
 * finds the session key missing or unregistered, the shell then shows the
 * repair gate instead of leaving the poster with a toast and no way forward.
 */
export const requestSignlessHealthRecheck = (): void => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SIGNLESS_RECHECK_EVENT));
  }
};

export const subscribeSignlessHealthRecheck = (
  listener: () => void
): (() => void) => {
  window.addEventListener(SIGNLESS_RECHECK_EVENT, listener);
  return () => window.removeEventListener(SIGNLESS_RECHECK_EVENT, listener);
};

/** Forget reused status checks, e.g. right after the session was (re)enabled. */
export const clearSignlessSessionHealthCache = (): void => {
  recentManagerChecks.clear();
};

export const checkSignlessSessionHealth = async (
  accountAddress: Address
): Promise<SignlessSessionHealth> => {
  const session = getSignlessSession(accountAddress);

  if (!session) {
    return { hasLocalSession: false, isManagerRegistered: false };
  }

  const isManagerRegistered = await readManagerRegistration(
    session.signerAddress
  );

  return {
    hasLocalSession: true,
    isManagerRegistered,
    signerAddress: session.signerAddress
  };
};

export const isSignlessSessionHealthy = (
  health: SignlessSessionHealth
): boolean => health.hasLocalSession && health.isManagerRegistered;

export const assertSignlessSessionHealthy = async (
  accountAddress: Address
): Promise<SignlessSessionRecord> => {
  const session = getSignlessSession(accountAddress);

  if (!session) {
    requestSignlessHealthRecheck();
    throw new SignlessSessionUnhealthyError(
      "Silent posting session key is missing. Complete setup to continue."
    );
  }

  const isManagerRegistered = await isSessionKeyAccountManager(
    session.signerAddress
  );

  if (!isManagerRegistered) {
    requestSignlessHealthRecheck();
    throw new SignlessSessionUnhealthyError(
      "Silent posting session key is not registered as an account manager."
    );
  }

  return session;
};

export default checkSignlessSessionHealth;
