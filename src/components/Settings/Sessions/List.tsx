import {
  ComputerDesktopIcon,
  DevicePhoneMobileIcon,
  GlobeAltIcon
} from "@heroicons/react/24/outline";
import { memo, useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import Skeleton from "@/components/Shared/Skeleton";
import Alert from "@/components/Shared/UI/Alert";
import Button from "@/components/Shared/UI/Button";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import cn from "@/helpers/cn";
import formatLocalizedDateTime from "@/helpers/datetime/formatLocalizedDateTime";
import errorToast from "@/helpers/errorToast";
import {
  hapticSelection,
  hapticSuccess,
  hapticWarning
} from "@/helpers/haptics";
import parseJwt from "@/helpers/parseJwt";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import {
  type AuthenticatedSessionsRequest,
  PageSize,
  useAuthenticatedSessionsQuery,
  useRevokeAuthenticationMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";
import type { ApolloClientError } from "@/types/errors";

const MOBILE_SESSION_PATTERN = /ios|android|iphone|ipad|mobile/i;

const List = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [revoking, setRevoking] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState<null | string>(
    null
  );
  const [sessionToRevoke, setSessionToRevoke] = useState<{
    authenticationId: string;
    isCurrent: boolean;
  } | null>(null);

  const currentSessionId = useMemo(() => {
    const { accessToken } = hydrateAuthTokens();
    return accessToken ? parseJwt(accessToken).sid : "";
  }, []);

  const onError = useCallback((error: ApolloClientError) => {
    setRevoking(false);
    setRevokingSessionId(null);
    setSessionToRevoke(null);
    hapticWarning();
    errorToast(error);
  }, []);

  const onCompleted = () => {
    setRevoking(false);
    setRevokingSessionId(null);
    setSessionToRevoke(null);
    hapticSuccess();
    toast.success(t("settings.sessionsPage.revoked"));
  };

  const [revokeAuthentication] = useRevokeAuthenticationMutation({
    onCompleted,
    onError,
    update: (cache) => {
      cache.evict({ id: "ROOT_QUERY" });
    }
  });

  const handleConfirmRevoke = async () => {
    if (!sessionToRevoke) {
      return;
    }

    const { authenticationId } = sessionToRevoke;
    hapticSelection();
    setRevoking(true);
    setRevokingSessionId(authenticationId);
    umami.track("revoke_session");

    await revokeAuthentication({
      variables: { request: { authenticationId } }
    });
  };

  const request: AuthenticatedSessionsRequest = { pageSize: PageSize.Fifty };
  const { data, error, fetchMore, loading, refetch } =
    useAuthenticatedSessionsQuery({
      skip: !currentAccount?.address,
      variables: { request }
    });

  const authenticatedSessions = useMemo(() => {
    const items = data?.authenticatedSessions?.items ?? [];
    if (!currentSessionId) {
      return items;
    }

    return items.toSorted((left, right) => {
      const leftCurrent = left.authenticationId === currentSessionId ? 0 : 1;
      const rightCurrent = right.authenticationId === currentSessionId ? 0 : 1;
      return leftCurrent - rightCurrent;
    });
  }, [currentSessionId, data?.authenticatedSessions?.items]);
  const pageInfo = data?.authenticatedSessions?.pageInfo;
  const hasMore = pageInfo?.next;

  const handleEndReached = useCallback(async () => {
    if (hasMore) {
      await fetchMore({
        variables: { request: { ...request, cursor: pageInfo?.next } }
      });
    }
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  const renderList = () => {
    if (loading) {
      return (
        <div aria-busy="true" className="divide-y divide-border-default">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              className="flex min-h-11 items-start justify-between gap-3 px-4 py-3.5 sm:px-5"
              key={`session-skeleton-${index}`}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <Skeleton className="mt-0.5 size-10 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-36 rounded" />
                    {index === 0 ? (
                      <Skeleton className="h-5 w-16 rounded-full" />
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <Skeleton className="h-3 w-48 max-w-full rounded" />
                    <Skeleton className="h-3 w-40 max-w-full rounded" />
                    <Skeleton className="h-3 w-36 max-w-full rounded" />
                  </div>
                </div>
              </div>
              <Skeleton className="h-8 w-20 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <ErrorMessage
          className="m-5"
          error={error}
          onRetry={() => refetch()}
          title={t("settings.sessionsPage.failedToLoad")}
        />
      );
    }

    if (!authenticatedSessions.length) {
      return (
        <EmptyState
          hideCard
          icon={<GlobeAltIcon className="size-icon-3xl" />}
          message={t("settings.sessionsPage.empty")}
        />
      );
    }

    return (
      <div className="virtual-divider-list-window">
        {authenticatedSessions.map((session) => {
          const isCurrent =
            Boolean(currentSessionId) &&
            session.authenticationId === currentSessionId;
          const isMobileSession = MOBILE_SESSION_PATTERN.test(
            `${session.os ?? ""} ${session.device ?? ""}`
          );
          const DeviceIcon = isMobileSession
            ? DevicePhoneMobileIcon
            : ComputerDesktopIcon;
          const title =
            [session.browser, session.os]
              .map((part) => part?.trim())
              .filter(Boolean)
              .join(" · ") ||
            session.device?.trim() ||
            session.origin?.trim() ||
            t("settings.sessionsPage.title");
          const isRevokingThis =
            revoking && revokingSessionId === session.authenticationId;

          return (
            <div
              className="flex min-h-11 flex-wrap items-start justify-between gap-3 px-4 py-3.5 sm:px-5"
              key={session.authenticationId}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span
                  className={cn(
                    "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full text-text-secondary",
                    SURFACE_INSET_CLASS
                  )}
                >
                  <DeviceIcon aria-hidden className="size-icon-xl" />
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold text-sm text-text-primary">
                      {title}
                    </span>
                    {isCurrent ? (
                      <span className="shrink-0 rounded-full bg-surface-selected px-2 py-0.5 font-semibold text-brand-text text-xs">
                        {t("settings.sessionsPage.currentDevice")}
                      </span>
                    ) : null}
                  </div>
                  <dl className="space-y-1 text-text-secondary text-xs">
                    {session.origin ? (
                      <div className="flex flex-wrap gap-x-1.5">
                        <dt className="font-medium text-text-secondary">
                          {t("settings.sessionsPage.origin")}
                        </dt>
                        <dd className="truncate text-text-primary">
                          {session.origin}
                        </dd>
                      </div>
                    ) : null}
                    <div className="flex flex-wrap gap-x-1.5">
                      <dt className="font-medium text-text-secondary">
                        {t("settings.sessionsPage.lastAccessed")}
                      </dt>
                      <dd className="tabular-nums">
                        {formatLocalizedDateTime(session.updatedAt, "session")}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-1.5">
                      <dt className="font-medium text-text-secondary">
                        {t("settings.sessionsPage.registered")}
                      </dt>
                      <dd className="tabular-nums">
                        {formatLocalizedDateTime(session.createdAt, "session")}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-x-1.5">
                      <dt className="font-medium text-text-secondary">
                        {t("settings.sessionsPage.expiresAt")}
                      </dt>
                      <dd className="tabular-nums">
                        {formatLocalizedDateTime(session.expiresAt, "session")}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
              <Button
                disabled={isRevokingThis}
                loading={isRevokingThis}
                onClick={() => {
                  hapticSelection();
                  setSessionToRevoke({
                    authenticationId: session.authenticationId,
                    isCurrent
                  });
                }}
                outline
                size="sm"
              >
                {t("settings.common.revoke")}
              </Button>
            </div>
          );
        })}
        <ListLoadMoreFooter
          hasMore={Boolean(hasMore)}
          onLoadMore={handleEndReached}
        />
      </div>
    );
  };

  // Beside the list and not in it: revoking reloads the list, and the alert
  // that asked for it would be gone before it could leave the screen.
  return (
    <>
      {renderList()}
      <Alert
        confirmText={t("settings.common.revoke")}
        description={
          sessionToRevoke?.isCurrent
            ? t("settings.sessionsPage.revokeCurrentConfirmDescription")
            : t("settings.sessionsPage.revokeConfirmDescription")
        }
        destructive
        isPerformingAction={revoking}
        onClose={() => {
          if (!revoking) {
            setSessionToRevoke(null);
          }
        }}
        onConfirm={() => {
          void handleConfirmRevoke();
        }}
        show={Boolean(sessionToRevoke)}
        title={t("settings.sessionsPage.revokeConfirmTitle")}
      />
    </>
  );
};

export default memo(List);
