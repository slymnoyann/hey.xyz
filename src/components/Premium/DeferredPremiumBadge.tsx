import { memo, useEffect } from "react";
import SoftErrorBoundary from "@/components/Common/SoftErrorBoundary";
import PremiumBadge from "@/components/Premium/PremiumBadge";
import { prefetchPremiumTiers } from "@/helpers/prefetchPremiumTiers";

interface DeferredPremiumBadgeProps {
  address: string | undefined | null;
  className?: string;
  size?: "sm" | "md" | "lg";
}

/**
 * Feed premium badge: kick multicall prefetch immediately and mount the seal
 * without idle delay so scroll-in rows do not wait for rIC.
 */
const DeferredPremiumBadge = ({
  address,
  className,
  size = "md"
}: DeferredPremiumBadgeProps) => {
  useEffect(() => {
    if (!address) {
      return;
    }

    prefetchPremiumTiers([address]);
  }, [address]);

  if (!address) {
    return null;
  }

  return (
    <SoftErrorBoundary>
      <PremiumBadge address={address} className={className} size={size} />
    </SoftErrorBoundary>
  );
};

export default memo(DeferredPremiumBadge);
