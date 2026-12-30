import { lazy, memo, Suspense, useEffect, useState } from "react";
import {
  preloadWeb3Provider,
  useWeb3Ready
} from "@/components/Common/Providers/DeferredWeb3Provider";
import Skeleton from "@/components/Shared/Skeleton";
import type { OnchainGmNetwork } from "@/data/onchainGm";
import cn from "@/helpers/cn";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { useLocale } from "@/hooks/useLocale";

const OnchainGmCard = lazy(() => import("./OnchainGmCard"));

interface LazyOnchainGmCardProps {
  className?: string;
  networkId: string;
  preview?: boolean;
}

let onchainGmNetworksPromise: Promise<Record<string, OnchainGmNetwork>> | null =
  null;

const loadOnchainGmNetworks = (): Promise<Record<string, OnchainGmNetwork>> => {
  onchainGmNetworksPromise ??= import("@/data/onchainGm").then(
    (module) => module.ONCHAIN_GM_NETWORKS
  );

  return onchainGmNetworksPromise;
};

/** Do not pull wagmi/viem into the home LCP window via mount. */
const ONCHAIN_GM_WEB3_IDLE_DELAY_MS = 5_500;

const ONCHAIN_GM_SKELETON_CLASS =
  "@sm:h-[6.25rem] h-[11.75rem] w-full rounded-control border border-border-default";

const LazyOnchainGmCard = ({
  className,
  networkId,
  preview = false
}: LazyOnchainGmCardProps) => {
  const { t } = useLocale();
  const isWeb3Ready = useWeb3Ready();
  const [network, setNetwork] = useState<OnchainGmNetwork | null>(null);

  useEffect(() => {
    return scheduleIdle(
      () => {
        void preloadWeb3Provider();
      },
      {
        delayMs: ONCHAIN_GM_WEB3_IDLE_DELAY_MS,
        timeoutMs: ONCHAIN_GM_WEB3_IDLE_DELAY_MS + 2_500
      }
    );
  }, []);

  useEffect(() => {
    if (!isWeb3Ready) {
      setNetwork(null);
      return;
    }

    let cancelled = false;

    void loadOnchainGmNetworks().then((networks) => {
      if (cancelled) {
        return;
      }

      setNetwork(networks[networkId] ?? null);
    });

    return () => {
      cancelled = true;
    };
  }, [isWeb3Ready, networkId]);

  if (!network || !isWeb3Ready) {
    return (
      <button
        aria-label={t("home.composer.onchainGm.toolbar")}
        className={cn("@container block w-full", className)}
        onPointerDown={() => {
          void preloadWeb3Provider();
        }}
        type="button"
      >
        <Skeleton className={ONCHAIN_GM_SKELETON_CLASS} />
      </button>
    );
  }

  return (
    <Suspense
      fallback={
        <div className={cn("@container w-full", className)}>
          <Skeleton className={ONCHAIN_GM_SKELETON_CLASS} />
        </div>
      }
    >
      <OnchainGmCard
        className={className}
        network={network}
        preview={preview}
      />
    </Suspense>
  );
};

export default memo(LazyOnchainGmCard);
