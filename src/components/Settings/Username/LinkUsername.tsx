import { AtSymbolIcon } from "@heroicons/react/24/outline";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import LazySmallSingleAccount from "@/components/Shared/Account/LazySmallSingleAccount";
import Skeleton from "@/components/Shared/Skeleton";
import Slug from "@/components/Shared/Slug";
import Alert from "@/components/Shared/UI/Alert";
import Button from "@/components/Shared/UI/Button";
import EmptyState from "@/components/Shared/UI/EmptyState";
import { Text } from "@/components/Shared/UI/Typography";
import { HEY_USERNAME_NAMESPACE } from "@/data/constants";
import errorToast from "@/helpers/errorToast";
import {
  hapticSelection,
  hapticSuccess,
  hapticWarning
} from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import {
  useAssignUsernameToAccountMutation,
  useUsernamesQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const LinkUsername = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [linkingUsername, setLinkingUsername] = useState<null | string>(null);
  const [pendingLink, setPendingLink] = useState<null | string>(null);
  const handleTransactionLifecycle = useTransactionLifecycle();

  const onCompleted = () => {
    setLinkingUsername(null);
    hapticSuccess();
    toast.success(t("settings.usernamePage.linkSuccess"));
  };

  const onError = useCallback((error: ApolloClientError) => {
    setLinkingUsername(null);
    hapticWarning();
    errorToast(error);
  }, []);

  const { data, loading } = useUsernamesQuery({
    variables: {
      request: {
        filter: {
          namespace: HEY_USERNAME_NAMESPACE,
          owner: currentAccount?.address
        }
      }
    }
  });

  const [assignUsernameToAccount] = useAssignUsernameToAccountMutation({
    onCompleted: async ({ assignUsernameToAccount }) => {
      if (assignUsernameToAccount.__typename === "AssignUsernameResponse") {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: assignUsernameToAccount
      });
    },
    onError
  });

  const handleLink = async (localName: string) => {
    if (!currentAccount) {
      return;
    }

    setLinkingUsername(localName);
    umami.track("link_username");

    return await assignUsernameToAccount({
      variables: { request: { username: { localName } } }
    });
  };

  const handleRequestLink = (localName: string) => {
    hapticSelection();
    setPendingLink(localName);
  };

  const handleConfirmLink = () => {
    const localName = pendingLink;
    setPendingLink(null);

    if (!localName) {
      return;
    }

    void handleLink(localName);
  };

  if (loading) {
    return (
      <div aria-busy="true" className="m-4 flex flex-col gap-y-4 sm:m-5">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-36 rounded" />
          <Skeleton className="h-3.5 w-64 max-w-full rounded" />
        </div>
        {Array.from({ length: 2 }, (_, index) => (
          <div
            className="flex min-h-11 items-center justify-between gap-3"
            key={`username-skeleton-${index}`}
          >
            <Skeleton className="h-4 w-32 rounded" />
            <Skeleton className="h-9 w-20 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  const usernames = data?.usernames.items;

  if (!usernames?.length) {
    return (
      <EmptyState
        hideCard
        icon={<AtSymbolIcon className="size-icon-3xl" />}
        message={t("settings.usernamePage.noUsernames")}
      />
    );
  }

  return (
    <div className="m-4 flex flex-col gap-y-4 sm:m-5">
      <div className="flex flex-col gap-y-1.5">
        <Text className="font-semibold">
          {t("settings.usernamePage.linkHeading")}
        </Text>
        <p className="text-sm text-text-secondary">
          {t("settings.usernamePage.linkDescription")}
        </p>
      </div>
      {usernames?.map((username) => (
        <div
          className="flex min-h-11 flex-wrap items-center justify-between gap-3"
          key={username.value}
        >
          <div className="flex min-w-0 items-center gap-2">
            <Slug className="font-bold" slug={username.value} />
            {username.linkedTo ? (
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <span>·</span>
                <div>{t("settings.usernamePage.linkedTo")}</div>
                <LazySmallSingleAccount address={username.linkedTo} />
              </div>
            ) : null}
          </div>
          {username.linkedTo ? null : (
            <Button
              disabled={linkingUsername === username.localName}
              loading={linkingUsername === username.localName}
              onClick={() => handleRequestLink(username.localName)}
              outline
            >
              {t("settings.usernamePage.link")}
            </Button>
          )}
        </div>
      ))}
      <Alert
        confirmText={t("settings.usernamePage.link")}
        description={t("settings.usernamePage.linkConfirm")}
        onClose={() => setPendingLink(null)}
        onConfirm={handleConfirmLink}
        show={pendingLink !== null}
        title={t("settings.usernamePage.linkHeading")}
      />
    </div>
  );
};

export default LinkUsername;
