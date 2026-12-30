import { createContext, type ReactNode, useContext, useMemo } from "react";

const OnchainGmSuppressionContext = createContext<readonly string[]>([]);

interface OnchainGmSuppressionProviderProps {
  children: ReactNode;
  networkId?: string | null;
}

export const OnchainGmSuppressionProvider = ({
  children,
  networkId
}: OnchainGmSuppressionProviderProps) => {
  const suppressedNetworkIds = useContext(OnchainGmSuppressionContext);
  const value = useMemo(() => {
    if (!networkId || suppressedNetworkIds.includes(networkId)) {
      return suppressedNetworkIds;
    }

    return [...suppressedNetworkIds, networkId];
  }, [networkId, suppressedNetworkIds]);

  return (
    <OnchainGmSuppressionContext.Provider value={value}>
      {children}
    </OnchainGmSuppressionContext.Provider>
  );
};

export const useOnchainGmSuppressedNetworkIds = (): readonly string[] =>
  useContext(OnchainGmSuppressionContext);
