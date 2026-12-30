import { NetworkStatus, useApolloClient } from "@apollo/client";
import { UserCircleIcon } from "@heroicons/react/24/outline";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { Address } from "viem";
import { useConfig } from "wagmi";
import WalletAccount from "@/components/Shared/Account/WalletAccount";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import Checkbox from "@/components/Shared/UI/Checkbox";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import {
  hapticSelection,
  hapticSuccess,
  hapticWarning
} from "@/helpers/haptics";
import {
  MANAGER_ACTIVITY_CACHE_TTL_MS,
  resolveManagerActivity
} from "@/helpers/managers/fetchManagerLastActivity";
import { trySendBulkRemoveAccountManagers } from "@/helpers/sendBulkRemoveAccountManagers";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";
import useHandleWrongNetwork from "@/hooks/useHandleWrongNetwork";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  type AccountManagerFragment,
  type AccountManagersRequest,
  PageSize,
  useAccountManagersQuery,
  useRemoveAccountManagerMutation
} from "@/indexer/generated";
import {
  applyAccountManagerActivity,
  getAccountManagerUsage,
  markAccountManagersSeen
} from "@/store/persisted/useAccountManagerUsageStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";
import ManagerRotationWarning from "./ManagerRotationWarning";
import Permission from "./Permission";

const ACTIVITY_LOOKUP_CONCURRENCY = 4;

const List = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const config = useConfig();
  const handleWrongNetwork = useHandleWrongNetwork();
  const [removingManager, setRemovingManager] =
    useState<AccountManagerFragment | null>(null);
  const [selectedManagers, setSelectedManagers] = useState<Set<string>>(
    () => new Set()
  );
  const [isBulkRemoving, setIsBulkRemoving] = useState(false);
  const { cache } = useApolloClient();
  const handleTransactionLifecycle = useTransactionLifecycle();

  const request = useMemo<AccountManagersRequest>(
    () => ({ pageSize: PageSize.Fifty }),
    []
  );
  const { data, error, fetchMore, loading, networkStatus } =
    useAccountManagersQuery({
      notifyOnNetworkStatusChange: true,
      variables: { request }
    });

  const isFetchingMore = networkStatus === NetworkStatus.fetchMore;
  const accountManagers = data?.accountManagers.items ?? [];
  const pageInfo = data?.accountManagers?.pageInfo;
  const hasMore = Boolean(pageInfo?.next);

  const seenManagers = useMemo(
    () =>
      accountManagers.map((accountManager) => ({
        addedAt: accountManager.addedAt,
        manager: accountManager.manager
      })),
    [accountManagers]
  );

  useEffect(() => {
    markAccountManagersSeen(seenManagers);
  }, [seenManagers]);

  const managerAddressKey = useMemo(
    () =>
      accountManagers
        .map((accountManager) => accountManager.manager.toLowerCase())
        .sort()
        .join(","),
    [accountManagers]
  );

  useEffect(() => {
    if (!managerAddressKey) {
      return;
    }

    const now = Date.now();
    const targets = managerAddressKey.split(",").filter((managerAddress) => {
      const record = getAccountManagerUsage(managerAddress);

      return (
        !record?.lastCheckedAt ||
        now - record.lastCheckedAt > MANAGER_ACTIVITY_CACHE_TTL_MS
      );
    });

    if (targets.length === 0) {
      return;
    }

    let cancelled = false;

    const resolveActivity = async () => {
      for (
        let index = 0;
        index < targets.length;
        index += ACTIVITY_LOOKUP_CONCURRENCY
      ) {
        const batch = targets.slice(index, index + ACTIVITY_LOOKUP_CONCURRENCY);
        const results = await Promise.all(
          batch.map(async (managerAddress) => ({
            managerAddress,
            snapshot: await resolveManagerActivity(managerAddress)
          }))
        );

        if (cancelled) {
          return;
        }

        for (const { managerAddress, snapshot } of results) {
          applyAccountManagerActivity(managerAddress, snapshot);
        }
      }
    };

    void resolveActivity();

    return () => {
      cancelled = true;
    };
  }, [managerAddressKey]);

  useEffect(() => {
    if (!hasMore || loading || isFetchingMore || !pageInfo?.next) {
      return;
    }

    void fetchMore({
      variables: { request: { ...request, cursor: pageInfo.next } }
    });
  }, [fetchMore, hasMore, isFetchingMore, loading, pageInfo?.next, request]);

  const selectedCount = selectedManagers.size;
  const allSelected =
    accountManagers.length > 0 &&
    accountManagers.every((manager) =>
      selectedManagers.has(manager.manager.toLowerCase())
    );

  const evictManagers = useCallback(
    (managers: AccountManagerFragment[]) => {
      for (const manager of managers) {
        cache.evict({ id: cache.identify(manager) });
      }
      cache.gc();
    },
    [cache]
  );

  const onError = useCallback((error: ApolloClientError) => {
    hapticWarning();
    errorToast(error);
    setRemovingManager(null);
    setIsBulkRemoving(false);
  }, []);

  const [removeAccountManagerMutation] = useRemoveAccountManagerMutation({
    onError
  });

  const removeManagerWithLifecycle = useCallback(
    async (manager: AccountManagerFragment) => {
      const result = await removeAccountManagerMutation({
        variables: { request: { manager: manager.manager } }
      });
      const transactionData = result.data?.removeAccountManager;

      if (!transactionData) {
        throw { message: t("common.errors.somethingWentWrong") };
      }

      await new Promise<void>((resolve, reject) => {
        void handleTransactionLifecycle({
          forceOwnerWallet: true,
          onCompleted: () => resolve(),
          onError: (lifecycleError) => reject(lifecycleError),
          transactionData
        });
      });
    },
    [handleTransactionLifecycle, removeAccountManagerMutation, t]
  );

  const handleRemoveManager = async (manager: AccountManagerFragment) => {
    if (!currentAccount) {
      return toast.error(t("common.errors.signWallet"));
    }

    hapticSelection();
    setRemovingManager(manager);

    try {
      await removeManagerWithLifecycle(manager);
      evictManagers([manager]);
      setSelectedManagers((previous) => {
        const next = new Set(previous);
        next.delete(manager.manager.toLowerCase());
        return next;
      });
      setRemovingManager(null);
      hapticSuccess();
      toast.success(t("settings.managerPage.managerRemoved"));
    } catch (caught) {
      onError(caught as ApolloClientError);
    }
  };

  const handleBulkRemoveManagers = async () => {
    if (!currentAccount) {
      return toast.error(t("common.errors.signWallet"));
    }

    const managersToRemove = accountManagers.filter((manager) =>
      selectedManagers.has(manager.manager.toLowerCase())
    );

    if (managersToRemove.length === 0) {
      return;
    }

    hapticSelection();
    setIsBulkRemoving(true);

    try {
      if (managersToRemove.length > 1) {
        await handleWrongNetwork({
          forceOwnerWallet: true,
          lensAccountAddress: currentAccount.address
        });

        const walletClient = await getWalletClientWithRetry(config, {
          account: currentAccount.address as Address
        });
        const batched =
          walletClient &&
          (await trySendBulkRemoveAccountManagers(
            walletClient,
            currentAccount.address as Address,
            managersToRemove.map((manager) => manager.manager as Address)
          ));

        if (batched) {
          evictManagers(managersToRemove);
          setSelectedManagers(new Set());
          setRemovingManager(null);
          setIsBulkRemoving(false);
          hapticSuccess();
          toast.success(
            formatTranslation(t("settings.managerPage.managersRemoved"), {
              count: String(managersToRemove.length)
            })
          );
          return;
        }
      }

      for (const manager of managersToRemove) {
        setRemovingManager(manager);
        await removeManagerWithLifecycle(manager);
      }

      evictManagers(managersToRemove);
      setSelectedManagers(new Set());
      setRemovingManager(null);
      setIsBulkRemoving(false);
      hapticSuccess();
      toast.success(
        managersToRemove.length === 1
          ? t("settings.managerPage.managerRemoved")
          : formatTranslation(t("settings.managerPage.managersRemoved"), {
              count: String(managersToRemove.length)
            })
      );
    } catch (caught) {
      onError(caught as ApolloClientError);
    }
  };

  const handleToggleManager = (managerAddress: string, checked: boolean) => {
    const key = managerAddress.toLowerCase();
    setSelectedManagers((previous) => {
      const next = new Set(previous);
      if (checked) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  };

  const handleToggleSelectAll = (checked: boolean) => {
    if (!checked) {
      setSelectedManagers(new Set());
      return;
    }

    setSelectedManagers(
      new Set(accountManagers.map((manager) => manager.manager.toLowerCase()))
    );
  };

  const isBusy = isBulkRemoving || Boolean(removingManager);

  const handleEndReached = useCallback(async () => {
    if (!hasMore || !pageInfo?.next || isFetchingMore) {
      return;
    }

    await fetchMore({
      variables: { request: { ...request, cursor: pageInfo.next } }
    });
  }, [fetchMore, hasMore, isFetchingMore, pageInfo?.next, request]);

  if (loading && accountManagers.length === 0) {
    return (
      <div aria-busy="true">
        <div className="flex min-h-11 items-center gap-3 border-border-default border-b px-4 py-3 sm:px-5">
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-4 w-28 rounded" />
        </div>
        <div className="divide-y divide-border-default">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              className="flex min-h-11 items-start justify-between gap-4 px-4 py-4 sm:p-5"
              key={`manager-skeleton-${index}`}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <Skeleton className="mt-1 size-4 shrink-0 rounded" />
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Skeleton className="size-8 shrink-0 rounded-avatar" />
                    <Skeleton className="h-4 w-32 rounded" />
                  </div>
                  <Skeleton className="h-4 w-44 rounded" />
                </div>
              </div>
              <Skeleton className="h-9 w-20 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={error}
        title={t("settings.managerPage.failedLoadManagers")}
      />
    );
  }

  if (!accountManagers.length) {
    return (
      <EmptyState
        hideCard
        icon={<UserCircleIcon className="size-icon-3xl" />}
        message={t("settings.managerPage.emptyManagers")}
      />
    );
  }

  return (
    <div>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 border-border-default border-b px-4 py-3 sm:px-5">
        <Checkbox
          checked={allSelected}
          disabled={isBusy}
          label={t("settings.managerPage.selectAllManagers")}
          onChange={(event) => handleToggleSelectAll(event.target.checked)}
        />
        {selectedCount > 0 ? (
          <Button
            disabled={isBusy}
            loading={isBulkRemoving}
            onClick={() => {
              void handleBulkRemoveManagers();
            }}
            outline
          >
            {formatTranslation(t("settings.managerPage.removeSelected"), {
              count: String(selectedCount)
            })}
          </Button>
        ) : null}
      </div>
      <div className="divide-y divide-border-default">
        {accountManagers.map((accountManager) => {
          const managerKey = accountManager.manager.toLowerCase();
          const isSelected = selectedManagers.has(managerKey);
          const isRemovingThis =
            removingManager?.manager.toLowerCase() === managerKey;

          return (
            <div
              className="flex min-h-11 flex-wrap items-start justify-between gap-4 px-4 py-4 sm:p-5"
              key={accountManager.manager}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <Checkbox
                  checked={isSelected}
                  disabled={isBusy}
                  onChange={(event) =>
                    handleToggleManager(
                      accountManager.manager,
                      event.target.checked
                    )
                  }
                />
                <div className="flex min-w-0 flex-col gap-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <WalletAccount address={accountManager.manager} />
                    {accountManager.isLensManager ? (
                      <span
                        className={cn(
                          SURFACE_WELL_CLASS,
                          "px-2 py-0.5 text-text-secondary text-xs"
                        )}
                      >
                        {t("settings.managerPage.lensManagerBadge")}
                      </span>
                    ) : null}
                  </div>
                  <Permission
                    enabled={
                      accountManager.permissions.canExecuteTransactions &&
                      accountManager.permissions.canTransferNative &&
                      accountManager.permissions.canTransferTokens
                    }
                    manager={accountManager}
                    title={t("settings.managerPage.canSpendFunds")}
                  />
                  <ManagerRotationWarning manager={accountManager} />
                </div>
              </div>
              <Button
                disabled={isBusy}
                loading={isRemovingThis && !isBulkRemoving}
                onClick={() => {
                  void handleRemoveManager(accountManager);
                }}
                outline
              >
                {t("settings.common.remove")}
              </Button>
            </div>
          );
        })}
      </div>
      <ListLoadMoreFooter
        hasMore={Boolean(hasMore)}
        onLoadMore={handleEndReached}
      />
    </div>
  );
};

export default List;
