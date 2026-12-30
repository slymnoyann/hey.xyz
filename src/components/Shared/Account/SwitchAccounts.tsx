import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router";
import Skeleton from "@/components/Shared/Skeleton";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import Spinner from "@/components/Shared/UI/Spinner";
import WarningMessage from "@/components/Shared/UI/WarningMessage";
import { ERRORS } from "@/data/errors";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import getAccount from "@/helpers/getAccount";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import reloadAllTabs from "@/helpers/reloadAllTabs";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import {
  ManagedAccountsVisibility,
  useAccountsAvailableQuery,
  useSwitchAccountMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { signIn } from "@/store/persisted/useAuthStore";
import SmallSingleAccount from "./SmallSingleAccount";

interface SwitchAccountsProps {
  onClose?: () => void;
}

const SwitchAccounts = ({ onClose }: SwitchAccountsProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loggingInAccountId, setLoggingInAccountId] = useState<null | string>(
    null
  );

  const managedByAddress = currentAccount?.owner?.trim() || undefined;

  const onError = useCallback((error?: unknown) => {
    setIsSubmitting(false);
    setLoggingInAccountId(null);
    errorToast(error);
  }, []);

  const { data, error, loading } = useAccountsAvailableQuery({
    skip: !managedByAddress,
    variables: {
      accountsAvailableRequest: {
        hiddenFilter: ManagedAccountsVisibility.NoneHidden,
        managedBy: managedByAddress as string
      },
      lastLoggedInAccountRequest: { address: managedByAddress as string }
    }
  });
  const [switchAccount] = useSwitchAccountMutation();

  const accountsAvailable = useMemo(() => {
    const items = data?.accountsAvailable.items || [];
    if (!currentAccount?.address) {
      return items;
    }

    const currentAddress = currentAccount.address.toLowerCase();
    return items.toSorted((left, right) => {
      const leftCurrent =
        left.account.address.toLowerCase() === currentAddress ? 0 : 1;
      const rightCurrent =
        right.account.address.toLowerCase() === currentAddress ? 0 : 1;
      return leftCurrent - rightCurrent;
    });
  }, [currentAccount?.address, data?.accountsAvailable.items]);

  if (!managedByAddress) {
    return (
      <WarningMessage
        className="m-5"
        message={t("navbar.switchAccountConnectWallet")}
        title={t("navbar.switchAccountNoWalletTitle")}
      />
    );
  }

  if (loading) {
    return (
      <div aria-busy="true" className="space-y-0.5 p-2">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            className="flex items-center justify-between gap-3 rounded-control px-3 py-3"
            key={`switch-account-skeleton-${index}`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <Skeleton className="size-10 shrink-0 rounded-avatar" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 w-28 rounded" />
                <Skeleton className="h-3 w-20 rounded" />
              </div>
            </div>
            {index === 0 ? (
              <Skeleton className="size-5 shrink-0 rounded-full" />
            ) : null}
          </div>
        ))}
        <span className="sr-only">{t("navbar.switchAccountLoading")}</span>
      </div>
    );
  }

  const handleSwitchAccount = async (account: string) => {
    if (currentAccount?.address.toLowerCase() === account.toLowerCase()) {
      return;
    }

    try {
      setLoggingInAccountId(account);
      setIsSubmitting(true);
      umami.track("switch_account");

      const auth = await switchAccount({ variables: { request: { account } } });

      if (auth.data?.switchAccount.__typename === "AuthenticationTokens") {
        const accessToken = auth.data?.switchAccount.accessToken;
        const refreshToken = auth.data?.switchAccount.refreshToken;
        signIn({ accessToken, refreshToken });
        reloadAllTabs();
        return;
      }

      return onError({ message: ERRORS.SomethingWentWrong });
    } catch {
      onError();
    }
  };

  return (
    <div className="max-h-[80vh] overflow-y-auto p-2">
      <ErrorMessage
        className="m-2"
        error={error}
        title={t("navbar.switchAccountFailedToLoad")}
      />
      <div className="flex flex-col gap-0.5">
        {accountsAvailable.map((accountAvailable) => {
          const account = accountAvailable.account;
          const accountAddress = account.address;
          const isCurrent =
            currentAccount?.address.toLowerCase() ===
            accountAddress.toLowerCase();
          const isSwitching =
            isSubmitting && accountAddress === loggingInAccountId;
          const accountInfo = getAccount(account);

          return (
            <button
              aria-current={isCurrent ? "true" : undefined}
              aria-label={`${t("navbar.switchAccount")}: ${accountInfo.name}`}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-control py-3 pr-3 pl-3 text-left transition-colors",
                "text-text-primary",
                isCurrent
                  ? "cursor-default bg-surface-inset"
                  : "cursor-pointer hover:bg-surface-hover focus-visible:bg-surface-hover"
              )}
              disabled={isSubmitting}
              key={accountAddress}
              onClick={() => {
                void handleSwitchAccount(accountAddress);
              }}
              type="button"
            >
              <div className={cn("min-w-0", isCurrent && "font-semibold")}>
                <SmallSingleAccount account={account} largeAvatar stackSlug />
              </div>
              {isSwitching ? (
                <Spinner size="xs" />
              ) : isCurrent ? (
                <CheckCircleIcon
                  aria-hidden
                  className="size-icon-lg shrink-0 text-brand-500"
                />
              ) : null}
            </button>
          );
        })}
      </div>
      {!error && accountsAvailable.length <= 1 ? (
        <div
          className={cn(
            "mt-2 space-y-1.5 rounded-control px-3 py-2.5 text-text-secondary text-xs",
            SURFACE_INSET_CLASS
          )}
        >
          <p className="text-pretty leading-relaxed">
            {t("settings.managerPage.emptyManaged")}
          </p>
          <Link
            className={cn(
              "inline-flex items-center gap-0.5 font-semibold text-brand-text hover:underline",
              FOCUS_RING_CLASS
            )}
            onClick={() => {
              hapticSelection();
              onClose?.();
            }}
            to="/settings/manager?tab=managed"
          >
            <span>{t("settings.managerPage.tabManaged")}</span>
            <ChevronRightIcon aria-hidden className="size-icon-xs shrink-0" />
          </Link>
        </div>
      ) : null}
    </div>
  );
};

export default SwitchAccounts;
