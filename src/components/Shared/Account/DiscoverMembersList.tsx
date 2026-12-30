import { UserPlusIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import SingleAccountShimmer from "@/components/Shared/Shimmer/SingleAccountShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { KnownFollowStatusProvider } from "@/context/BulkFollowStatusContext";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import cn from "@/helpers/cn";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import useConnectSuggestions from "@/hooks/useConnectSuggestions";
import { useLocale } from "@/hooks/useLocale";
import useProgressiveRowCount from "@/hooks/useProgressiveRowCount";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const SHIMMER_COUNT = 6;
const ROW_STEP = 8;
/** Unpainted rows left when the next plan is asked for: two screens or more. */
const LOAD_MORE_REMAINING = 24;
const DEFER_MOUNT_MS = 400;

interface DiscoverMembersListProps {
  className?: string;
  /** Wait for idle before fetching so feed GraphQL wins the cold path. */
  deferMount?: boolean;
  /** Pin the app's own profiles above the paid tail (the Connect page). */
  showPinnedAccounts?: boolean;
  showIntro?: boolean;
}

const ConnectListShimmer = ({ count = SHIMMER_COUNT }: { count?: number }) => (
  <div>
    {Array.from({ length: count }, (_, index) => (
      <div
        className={cn("divider py-4", index === count - 1 && "border-b-0")}
        key={`connect-shimmer-${index}`}
      >
        <SingleAccountShimmer showBio showFollowUnfollowButton />
      </div>
    ))}
  </div>
);

const DiscoverMembersList = ({
  className,
  deferMount = false,
  showIntro = false,
  showPinnedAccounts = false
}: DiscoverMembersListProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [canMount, setCanMount] = useState(!deferMount);

  useEffect(() => {
    if (!deferMount) {
      setCanMount(true);
      return;
    }

    setCanMount(false);
    return scheduleIdle(() => setCanMount(true), {
      delayMs: DEFER_MOUNT_MS,
      timeoutMs: 1500
    });
  }, [deferMount]);

  const {
    error: membersError,
    followStatusMap,
    hasMore,
    isLoading: showShimmer,
    loadMore,
    suggestedAccounts
  } = useConnectSuggestions({
    enabled: canMount,
    minCount: ROW_STEP,
    showPinnedAccounts
  });

  const scrollRootRef = useOptionalMainColumnScrollRef();
  // Over a hundred profiles: rows are built as the reader gets near them.
  const { count: paintedCount, endRef } = useProgressiveRowCount(
    suggestedAccounts.length,
    { initial: ROW_STEP, scrollRootRef, step: ROW_STEP }
  );
  const isNearEnd =
    !showShimmer &&
    hasMore &&
    suggestedAccounts.length - paintedCount <= LOAD_MORE_REMAINING;

  useEffect(() => {
    if (isNearEnd) {
      loadMore();
    }
  }, [isNearEnd, loadMore]);

  const viewerAddress = currentAccount?.address;
  const hasSuggestions = suggestedAccounts.length > 0;

  return (
    <div className={cn(PROFILE_SHELL_CLASS, className)}>
      {showIntro ? (
        <div className="border-border-subtle border-b px-5 py-4">
          <p className="text-pretty text-sm text-text-secondary leading-relaxed">
            {t("connect.description")}
          </p>
        </div>
      ) : null}
      {/* The rows bring their own 16px: more here left a gap above the first. */}
      <div className="px-5 pt-1 pb-5">
        {membersError ? (
          <ErrorMessage error={membersError} title={t("connect.loadFailed")} />
        ) : null}
        {showShimmer ? <ConnectListShimmer /> : null}
        {!showShimmer && !membersError && hasSuggestions ? (
          <KnownFollowStatusProvider value={followStatusMap}>
            <div>
              {suggestedAccounts
                .slice(0, paintedCount)
                .map((account, index) => (
                  <div
                    className={cn(
                      "divider py-4",
                      !hasMore &&
                        index === suggestedAccounts.length - 1 &&
                        "border-b-0"
                    )}
                    key={account.address}
                  >
                    <SingleAccount
                      account={account}
                      hideFollowButton={viewerAddress === account.address}
                      hideUnfollowButton={viewerAddress === account.address}
                      showBio
                      showUserPreview={false}
                    />
                  </div>
                ))}
              {paintedCount < suggestedAccounts.length ? (
                <div aria-hidden className="h-px" ref={endRef} />
              ) : hasMore ? (
                <ConnectListShimmer count={2} />
              ) : null}
            </div>
          </KnownFollowStatusProvider>
        ) : null}
        {!showShimmer && !membersError && !hasSuggestions ? (
          <EmptyState
            icon={<UserPlusIcon className="size-icon-3xl" />}
            message={t("connect.empty")}
          />
        ) : null}
      </div>
    </div>
  );
};

export default DiscoverMembersList;
