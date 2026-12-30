import { createContext, type ReactNode, useContext } from "react";
import { useStore } from "zustand";
import {
  resolveIsFollowedByMe,
  useBulkFollowStatusMap
} from "@/hooks/useBulkFollowStatusMap";
import { optimisticFollowStore } from "@/store/non-persisted/account/useOptimisticFollowStore";

const BulkFollowStatusContext = createContext<ReadonlyMap<
  string,
  boolean
> | null>(null);

interface BulkFollowStatusProviderProps {
  accountAddresses: readonly string[];
  children: ReactNode;
  skip?: boolean;
}

/**
 * For a list that has already read whom the reader follows. Its rows take the
 * answer from here; each used to send a request of its own.
 */
export const KnownFollowStatusProvider = BulkFollowStatusContext.Provider;

export const useIsFollowStatusProvided = (): boolean =>
  useContext(BulkFollowStatusContext) !== null;

export const BulkFollowStatusProvider = ({
  accountAddresses,
  children,
  skip = false
}: BulkFollowStatusProviderProps) => {
  const { map: followStatusMap } = useBulkFollowStatusMap({
    accountAddresses,
    skip
  });

  return (
    <BulkFollowStatusContext.Provider value={followStatusMap}>
      {children}
    </BulkFollowStatusContext.Provider>
  );
};

export const useResolvedIsFollowedByMe = (
  accountAddress: string,
  fallback?: boolean | null
): boolean => {
  const map = useContext(BulkFollowStatusContext);
  const normalizedAddress = accountAddress.toLowerCase();
  const optimisticState = useStore(
    optimisticFollowStore,
    (state) => state.followStateByAddress[normalizedAddress]
  );

  if (typeof optimisticState === "boolean") {
    return optimisticState;
  }

  return resolveIsFollowedByMe(map ?? undefined, accountAddress, fallback);
};
