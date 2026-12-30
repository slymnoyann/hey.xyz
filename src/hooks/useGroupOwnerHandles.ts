import { useApolloClient } from "@apollo/client";
import { useEffect, useMemo, useRef, useState } from "react";
import { fetchAccountsByAddresses } from "@/helpers/fetchAccountsByAddresses";
import formatAddress from "@/helpers/formatAddress";
import getAccount from "@/helpers/getAccount";
import isSameAddress from "@/helpers/isSameAddress";
import type { GroupFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

export const formatGroupOwnerHandle = (username: string): string => {
  if (username.startsWith("#")) {
    return username;
  }

  return username.startsWith("0x") ? `#${username}` : `@${username}`;
};

const useGroupOwnerHandles = (
  groups: readonly GroupFragment[]
): Record<string, string> => {
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const [fetchedHandlesByAddress, setFetchedHandlesByAddress] = useState<
    Record<string, string>
  >({});
  const fetchedAddressesRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const missingAddresses: string[] = [];
    const seenInBatch = new Set<string>();

    for (const group of groups) {
      const owner = group.owner?.trim();

      if (!owner || isSameAddress(owner, currentAccount?.address)) {
        continue;
      }

      const key = owner.toLowerCase();

      if (fetchedAddressesRef.current.has(key) || seenInBatch.has(key)) {
        continue;
      }

      seenInBatch.add(key);
      missingAddresses.push(owner);
    }

    if (missingAddresses.length === 0) {
      return;
    }

    for (const address of missingAddresses) {
      fetchedAddressesRef.current.add(address.toLowerCase());
    }

    void fetchAccountsByAddresses(apolloClient, missingAddresses)
      .then((accounts) => {
        if (!isMountedRef.current) {
          return;
        }

        const resolvedByAddress = new Map(
          accounts.map((account) => [
            account.address.toLowerCase(),
            formatGroupOwnerHandle(getAccount(account).username)
          ])
        );

        setFetchedHandlesByAddress((previous) => {
          const next = { ...previous };
          let changed = false;

          for (const address of missingAddresses) {
            const key = address.toLowerCase();
            const handle =
              resolvedByAddress.get(key) ??
              formatGroupOwnerHandle(formatAddress(address));

            if (next[key] !== handle) {
              next[key] = handle;
              changed = true;
            }
          }

          return changed ? next : previous;
        });
      })
      .catch(() => {
        for (const address of missingAddresses) {
          fetchedAddressesRef.current.delete(address.toLowerCase());
        }
      });
  }, [apolloClient, currentAccount?.address, groups]);

  return useMemo(() => {
    if (!currentAccount?.address) {
      return fetchedHandlesByAddress;
    }

    const currentKey = currentAccount.address.toLowerCase();
    const currentHandle = formatGroupOwnerHandle(
      getAccount(currentAccount).username
    );

    if (fetchedHandlesByAddress[currentKey] === currentHandle) {
      return fetchedHandlesByAddress;
    }

    return {
      ...fetchedHandlesByAddress,
      [currentKey]: currentHandle
    };
  }, [currentAccount, fetchedHandlesByAddress]);
};

export default useGroupOwnerHandles;
