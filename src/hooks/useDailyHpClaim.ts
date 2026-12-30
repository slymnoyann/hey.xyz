import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { DAILY_HP_BONUS_HP } from "@/helpers/dailyHpCard";
import { hapticSuccess } from "@/helpers/haptics";
import { withToast } from "@/helpers/lazyToast";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import {
  claimDailyHp,
  DAILY_HP_CLAIM_QUERY_KEY,
  type DailyHpClaimStatus,
  fetchDailyHpClaimStatus,
  isWaitingForDailyHpAction
} from "@/helpers/supabase/dailyHpClaim";
import { getDailyHpClaimFunctionUrl } from "@/helpers/supabase/getSupabaseConfig";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import {
  hydrateAuthTokens,
  useAuthStore
} from "@/store/persisted/useAuthStore";

const REFETCH_INTERVAL_MS = 30_000;
/** Without an action of this tab the answer hardly changes. */
const RESTING_STALE_MS = 10 * 60_000;
const ERROR_RETRY_INTERVAL_MS = 60_000;
/**
 * The forced on-chain look costs the function a chain scan (1–6 s measured).
 * It used to run on every card mount, so each return to Home paid it again.
 * Once per address per sync window is enough: the server cron covers the rest,
 * and the composer / repost paths still request a scan right after an action.
 */
const FORCED_REFRESH_MIN_INTERVAL_MS = 5 * 60_000;
const lastForcedRefreshAtByAddress = new Map<string, number>();

const shouldForceRefresh = (address: string | null): boolean => {
  if (!address) {
    return false;
  }

  const lastAt = lastForcedRefreshAtByAddress.get(address);
  const now = Date.now();

  if (lastAt !== undefined && now - lastAt < FORCED_REFRESH_MIN_INTERVAL_MS) {
    return false;
  }

  lastForcedRefreshAtByAddress.set(address, now);
  return true;
};
const MISS_REFRESH_COOLDOWN_MS = 60_000;
/** Guard against a nonsense reset value scheduling a timer far beyond the day. */
const MAX_RESET_TIMEOUT_MS = 24 * 60 * 60 * 1000;

export const dailyHpClaimQueryKey = (address: string | null) => [
  DAILY_HP_CLAIM_QUERY_KEY,
  address
];

/**
 * The wait comes from the server and is anchored to a monotonic reading, so a
 * device clock that is off cannot fire the refresh early or late.
 */
const resolveResetDelayMs = (
  resetInSeconds: number | null,
  receivedAtMs: number | null
): number | null => {
  if (resetInSeconds === null || receivedAtMs === null || resetInSeconds <= 0) {
    return null;
  }

  const deadlineMs = receivedAtMs + resetInSeconds * 1000;
  const remainingMs = Math.max(0, deadlineMs - performance.now());

  return Math.min(remainingMs, MAX_RESET_TIMEOUT_MS);
};

const useDailyHpClaim = () => {
  const queryClient = useQueryClient();
  const { currentAccount } = useAccountStore();
  const { accessToken } = useAuthStore();
  const { t } = useLocale();
  const address = currentAccount?.address?.toLowerCase() ?? null;
  const queryKey = dailyHpClaimQueryKey(address);
  const [isSessionReady, setIsSessionReady] = useState(false);
  const lastMissRefreshAtRef = useRef(0);

  // Reading the persisted token through the store keeps this reactive: hydrate
  // can finish after the first paint, and a plain helper read would stay false.
  const isEnabled =
    Boolean(address) &&
    Boolean(getDailyHpClaimFunctionUrl()) &&
    Boolean(accessToken ?? hydrateAuthTokens().accessToken);

  // Keep the sidebar card off the cold path: the query starts once the first
  // paint and any in-flight scroll work are done.
  useEffect(() => {
    setIsSessionReady(false);

    if (!address) {
      return;
    }

    return scheduleIdle(
      () => {
        setIsSessionReady(true);
      },
      { timeoutMs: 1500 }
    );
  }, [address]);

  useEffect(() => {
    lastMissRefreshAtRef.current = 0;
  }, [address]);

  const query = useQuery({
    enabled: isEnabled && isSessionReady,
    // The first read of a session forces an on-chain look so a payment made a
    // moment ago shows up immediately; later polls read the stored answer.
    queryFn: () =>
      fetchDailyHpClaimStatus({ refresh: shouldForceRefresh(address) }),
    queryKey,
    // Only an action changes the answer, so the card looks again for a few
    // minutes after one and otherwise rests. Coming back to the tab, a claim
    // and 00:00 UTC each read it too.
    refetchInterval: (query) => {
      // The card says it retries on its own after a failure.
      if (query.state.status === "error") {
        return ERROR_RETRY_INTERVAL_MS;
      }

      const data = query.state.data;

      if (
        !isWaitingForDailyHpAction() ||
        data?.excluded ||
        (data?.state === "claimed_today" &&
          data.tasks.every((task) => task.claimed))
      ) {
        return false;
      }

      return REFETCH_INTERVAL_MS;
    },
    // A remount or a return to the tab reuses the last answer instead of
    // calling the function again; the 00:00 UTC timer and post/repost
    // invalidations keep it current.
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    retry: 1,
    staleTime: () =>
      isWaitingForDailyHpAction() ? REFETCH_INTERVAL_MS : RESTING_STALE_MS
  });

  const { receivedAtMs, resetInSeconds } = query.data ?? {};

  // React Query already refetches on focus/visibility; this timer exists for the
  // 00:00 UTC rollover so the button returns without waiting for a poll.
  useEffect(() => {
    const delayMs = resolveResetDelayMs(
      resetInSeconds ?? null,
      receivedAtMs ?? null
    );

    if (delayMs === null) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void queryClient.invalidateQueries({ queryKey });
    }, delayMs + 1_000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [receivedAtMs, resetInSeconds, queryClient, queryKey]);

  const refreshAfterMiss = useCallback(async () => {
    if (Date.now() - lastMissRefreshAtRef.current < MISS_REFRESH_COOLDOWN_MS) {
      return;
    }

    lastMissRefreshAtRef.current = Date.now();
    await queryClient.fetchQuery({
      queryFn: () => fetchDailyHpClaimStatus({ refresh: true }),
      queryKey,
      staleTime: 0
    });
  }, [queryClient, queryKey]);

  const claimMutation = useMutation({
    mutationFn: claimDailyHp,
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData<DailyHpClaimStatus>(
          queryKey,
          context.previous
        );
      }

      const message = t("sidebar.dailyHpClaim.error");
      withToast((toast) => {
        toast.error(message);
      });
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey });
      const previous =
        queryClient.getQueryData<DailyHpClaimStatus>(queryKey) ?? null;

      if (previous) {
        const paidHp = previous.claimableHp;
        const tasks = previous.tasks.map((task) => ({
          ...task,
          claimed: task.done
        }));

        if (previous.claimed) {
          // A top-up pays the new tasks only; the card stamp already landed.
          queryClient.setQueryData<DailyHpClaimStatus>(queryKey, {
            ...previous,
            awardedHp: previous.todayHp + paidHp,
            cardEarnedHp: previous.cardEarnedHp + paidHp,
            claimableHp: 0,
            justClaimed: true,
            nextAwardedHp: previous.dailyMaxHp + previous.bonusHp,
            state: "claimed_today",
            tasks,
            todayHp: previous.todayHp + paidHp
          });
        } else {
          const progress = Math.min(previous.progress + 1, 7);
          const completed = progress === 7;
          // `bonusHp` describes the day *after* this claim, so it moves to the
          // new step. A completed card resets it: the next claim day opens a
          // fresh card at step 1 with no bonus.
          const upcomingStep = Math.min(progress + 1, 7);
          const upcomingBonus =
            completed || upcomingStep !== 7 ? 0 : DAILY_HP_BONUS_HP;

          queryClient.setQueryData<DailyHpClaimStatus>(queryKey, {
            ...previous,
            awardedHp: paidHp,
            bonusHp: upcomingBonus,
            cardCompleted: completed,
            cardEarnedHp: previous.cardEarnedHp + paidHp,
            claimableHp: 0,
            claimed: true,
            justClaimed: true,
            nextAwardedHp: previous.dailyMaxHp + upcomingBonus,
            nextStep: upcomingStep,
            progress,
            state: "claimed_today",
            tasks,
            todayHp: paidHp
          });
        }
      }

      return { previous };
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
    onSuccess: (data) => {
      queryClient.setQueryData<DailyHpClaimStatus>(queryKey, data);

      if (data.justClaimed) {
        hapticSuccess();
        return;
      }

      // The claim did not land. One forced re-check covers the case where the
      // payment is on chain but not indexed yet; the cooldown prevents a loop.
      if (!data.claimed) {
        void refreshAfterMiss();
      }
    }
  });

  const status = query.data ?? null;

  return {
    claim: async (): Promise<DailyHpClaimStatus | null> => {
      if (claimMutation.isPending) {
        return null;
      }

      try {
        return await claimMutation.mutateAsync();
      } catch {
        return null;
      }
    },
    isClaiming: claimMutation.isPending,
    // Waiting for its turn is loading too: `query.isLoading` is false until the
    // request goes out, and the card said for a frame that nothing was there.
    isLoading: isEnabled && query.isPending && query.fetchStatus !== "paused",
    // The card stays visible on failure, but must not imply the user has an
    // actionable claim when the service itself is unreachable.
    isUnavailable: query.isError && !status,
    status
  };
};

export default useDailyHpClaim;
