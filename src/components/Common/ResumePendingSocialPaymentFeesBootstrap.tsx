import { useApolloClient } from "@apollo/client";
import { useEffect } from "react";
import { reconcilePersistedPublishRecoveries } from "@/helpers/publish/publishRecovery";
import useResumePendingSocialPaymentFees from "@/hooks/useResumePendingSocialPaymentFees";

interface ResumePendingSocialPaymentFeesBootstrapProps {
  enabled: boolean;
  lensAccountAddress?: `0x${string}`;
}

const ResumePendingSocialPaymentFeesBootstrap = ({
  enabled,
  lensAccountAddress
}: ResumePendingSocialPaymentFeesBootstrapProps) => {
  const apolloClient = useApolloClient();

  useResumePendingSocialPaymentFees({
    enabled,
    lensAccountAddress
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }

    void reconcilePersistedPublishRecoveries(apolloClient);
  }, [apolloClient, enabled]);

  return null;
};

export default ResumePendingSocialPaymentFeesBootstrap;
