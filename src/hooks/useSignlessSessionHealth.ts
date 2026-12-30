import { useCallback, useEffect, useState } from "react";
import type { Address } from "viem";
import {
  checkSignlessSessionHealth,
  clearSignlessSessionHealthCache,
  isSignlessSessionHealthy,
  subscribeSignlessHealthRecheck
} from "@/helpers/signless/ensureSignlessSessionHealth";

interface RecheckHealthOptions {
  optimistic?: boolean;
}

interface UseSignlessSessionHealthResult {
  checking: boolean;
  isHealthy: boolean | null;
  isRepairMode: boolean;
  recheckHealth: (options?: RecheckHealthOptions) => void;
  requiresSignlessGate: boolean;
}

const useSignlessSessionHealth = (
  accountAddress: Address | undefined,
  isSignlessOnLens: boolean,
  skip: boolean
): UseSignlessSessionHealthResult => {
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(!skip && Boolean(accountAddress));
  const [healthCheckVersion, setHealthCheckVersion] = useState(0);

  const skipSignlessHealth = skip || !accountAddress;

  const recheckHealth = useCallback((options?: RecheckHealthOptions) => {
    // An explicit re-check (after enabling or repairing) must ask the network.
    clearSignlessSessionHealthCache();

    if (options?.optimistic) {
      setIsHealthy(true);
    }
    setHealthCheckVersion((version) => version + 1);
  }, []);

  // A transaction that found the session broken asks for a re-check, so the
  // repair gate shows up right away.
  useEffect(
    () => subscribeSignlessHealthRecheck(() => recheckHealth()),
    [recheckHealth]
  );

  useEffect(() => {
    if (skipSignlessHealth) {
      setChecking(false);
      setIsHealthy(null);
      return;
    }

    let cancelled = false;
    const isRecheck = healthCheckVersion > 0;

    if (!isRecheck) {
      setChecking(true);
    }

    void checkSignlessSessionHealth(accountAddress)
      .then((health) => {
        if (cancelled) {
          return;
        }

        setIsHealthy(isSignlessSessionHealthy(health));
        setChecking(false);
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }
        console.warn("[Hey Signless] Session health check failed", error);
        setIsHealthy(false);
        setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [accountAddress, healthCheckVersion, skipSignlessHealth]);

  const isRepairMode = isSignlessOnLens && isHealthy === false;

  const requiresSignlessGate =
    !skip &&
    Boolean(accountAddress) &&
    !checking &&
    (!isSignlessOnLens || isHealthy === false);

  return {
    checking,
    isHealthy,
    isRepairMode,
    recheckHealth,
    requiresSignlessGate
  };
};

export default useSignlessSessionHealth;
