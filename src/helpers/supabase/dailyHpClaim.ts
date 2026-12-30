import {
  getDailyHpClaimFunctionUrl,
  getSupabaseConfig
} from "@/helpers/supabase/getSupabaseConfig";
import { getFreshLensAccessToken } from "@/helpers/tokenManager";

export const DAILY_HP_CLAIM_QUERY_KEY = "dailyHpClaim";

export type DailyHpClaimState = "claimable" | "claimed_today" | "not_eligible";

/**
 * Action codes the daily tasks are keyed by: the four social payments (post,
 * comment, repost, quote) and 4, a tokenized-stock trade made through Hey.
 */
export type DailyHpTaskActionType = 0 | 1 | 2 | 3 | 4;

export const DAILY_HP_STOCK_TRADE_ACTION_TYPE = 4;

export interface DailyHpTask {
  actionType: DailyHpTaskActionType;
  /** Already paid today. */
  claimed: boolean;
  /** Performed today (paid on chain), claimed or not. */
  done: boolean;
}

export interface DailyHpClaimStatus {
  actionCount: number;
  /** HP for today's claim, or the next claim when nothing is claimed yet. */
  awardedHp: number;
  /** HP per daily task: 1 normally, 2 for active Ultra. */
  baseHp: number;
  /** Bonus attached to the next claim: 0 or 7. */
  bonusHp: number;
  cardCompleted: boolean;
  cardEarnedHp: number;
  cardStartedDay: string | null;
  claimDay: string | null;
  /** What a claim pays right now (pending tasks, plus +7 on a seventh stamp). */
  claimableHp: number;
  claimed: boolean;
  /** Task HP ceiling for one day: 5, or 10 for active Ultra. */
  dailyMaxHp: number;
  /** Only true on the POST that wrote the claim, never on a status read. */
  justClaimed: boolean;
  eligible: boolean;
  /** Account is on the HP exclusion list; it can never claim. */
  excluded: boolean;
  /** Claim days belonging to the current card, oldest first. */
  history: string[];
  isUltra: boolean;
  leaderboardRefreshed: boolean;
  nextAwardedHp: number;
  nextResetAt: string | null;
  nextStep: number;
  perTaskHp: number;
  progress: number;
  reason: string | null;
  /**
   * Monotonic client reading taken when this payload arrived. Pairs with
   * `resetInSeconds`, so the countdown never trusts the device clock.
   */
  receivedAtMs: number;
  /** Seconds until the next reset as the server measured them, not the client. */
  resetInSeconds: number;
  state: DailyHpClaimState;
  /** Result of a `stock_trade` verification call, when applicable. */
  stockTradeStatus?: string | null;
  syncRan: boolean;
  /** Why the on-demand chain scan did or did not run. */
  syncStatus: "ok" | "rate_limited" | "scan_failed" | "skipped";
  /** Post, comment, repost, quote and stock trade, in that order. */
  tasks: DailyHpTask[];
  /** HP already claimed today. */
  todayHp: number;
  /** POST-only: the claim added to an earlier claim of the same day. */
  topUp: boolean;
  /** POST-only result fields. */
  earnedHp: number;
  newBalance: number | null;
  step: number;
  /** Lifetime HP as the leaderboard tracks it. */
  totalHp: number;
}

interface DailyHpClaimRequest {
  action: "status" | "claim" | "stock_trade";
  refresh?: boolean;
  txHash?: string;
}

class DailyHpClaimRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DailyHpClaimRequestError";
  }
}

/**
 * A just-published action is not visible to the next status read until the
 * function rescans the chain. The composer sets this flag before invalidating
 * the query so the refetch costs one scan instead of waiting for the 5-minute
 * cron.
 */
let refreshRequested = false;
/** How long after an action the card keeps looking for it. */
const ACTION_WATCH_MS = 3 * 60_000;
let lastActionAt = 0;

export const requestDailyHpClaimRefresh = (): void => {
  refreshRequested = true;
  lastActionAt = Date.now();
};

/** An action of this tab may not be counted yet. */
export const isWaitingForDailyHpAction = (): boolean =>
  lastActionAt > 0 && Date.now() - lastActionAt < ACTION_WATCH_MS;

const consumeRefreshRequest = (): boolean => {
  const requested = refreshRequested;
  refreshRequested = false;

  return requested;
};

export const DAILY_HP_TASK_ACTION_TYPES: readonly DailyHpTaskActionType[] = [
  0, 1, 2, 3, 4
];

const DAILY_HP_TASK_COUNT = DAILY_HP_TASK_ACTION_TYPES.length;

/** Always five tasks in a fixed order, whatever the server sent. */
export const normalizeTasks = (tasks: unknown): DailyHpTask[] => {
  const byType = new Map<number, Partial<DailyHpTask>>();

  if (Array.isArray(tasks)) {
    for (const task of tasks as Partial<DailyHpTask>[]) {
      if (task && typeof task.actionType === "number") {
        byType.set(task.actionType, task);
      }
    }
  }

  return DAILY_HP_TASK_ACTION_TYPES.map((actionType) => {
    const task = byType.get(actionType);
    const done = Boolean(task?.done);

    return {
      actionType,
      claimed: done && Boolean(task?.claimed),
      done
    };
  });
};

const resolveState = (
  payload: Partial<DailyHpClaimStatus>
): DailyHpClaimState => {
  if (
    payload.state === "claimable" ||
    payload.state === "claimed_today" ||
    payload.state === "not_eligible"
  ) {
    return payload.state;
  }

  if (payload.claimed) {
    return "claimed_today";
  }

  return payload.eligible ? "claimable" : "not_eligible";
};

/**
 * The server measures the wait, so the client never subtracts its own clock.
 * Deployments that predate `resetInSeconds` fall back to the reset timestamp,
 * which is the old behaviour rather than a countdown stuck at zero.
 */
const resolveResetInSeconds = (
  payload: Partial<DailyHpClaimStatus>
): number => {
  if (typeof payload.resetInSeconds === "number") {
    return Math.max(0, Math.floor(payload.resetInSeconds));
  }

  const resetAtMs = payload.nextResetAt
    ? new Date(payload.nextResetAt).getTime()
    : Number.NaN;

  if (!Number.isFinite(resetAtMs)) {
    return 0;
  }

  return Math.max(0, Math.floor((resetAtMs - Date.now()) / 1000));
};

const requestDailyHpClaim = async (
  input: DailyHpClaimRequest
): Promise<DailyHpClaimStatus> => {
  const config = getSupabaseConfig();
  const functionUrl = getDailyHpClaimFunctionUrl();
  // Refreshed first when it is expiring: a stale token is a guaranteed 401.
  const accessToken = await getFreshLensAccessToken();

  if (!config || !functionUrl) {
    throw new DailyHpClaimRequestError("Daily HP service is not configured");
  }

  if (!accessToken) {
    throw new DailyHpClaimRequestError("Missing Lens access token");
  }

  const response = await fetch(functionUrl, {
    body: JSON.stringify(input),
    headers: {
      Authorization: `Bearer ${config.anonKey}`,
      apikey: config.anonKey,
      "Content-Type": "application/json",
      "X-Lens-Access-Token": accessToken
    },
    method: "POST"
  });

  if (!response.ok) {
    throw new DailyHpClaimRequestError("Failed to load the daily HP claim");
  }

  const payload = (await response.json()) as Partial<DailyHpClaimStatus>;
  const receivedAtMs = performance.now();
  const progress = Number(payload.progress ?? 0);
  const perTaskHp = Number(payload.perTaskHp ?? payload.baseHp ?? 1);
  const nextStep = Number(payload.nextStep ?? Math.min(progress + 1, 7));

  return {
    actionCount: Number(payload.actionCount ?? 0),
    awardedHp: Number(payload.awardedHp ?? 1),
    baseHp: Number(payload.baseHp ?? payload.awardedHp ?? 1),
    bonusHp: Number(payload.bonusHp ?? (nextStep === 7 ? 7 : 0)),
    cardCompleted: Boolean(payload.cardCompleted),
    cardEarnedHp: Number(payload.cardEarnedHp ?? 0),
    cardStartedDay: payload.cardStartedDay ?? null,
    claimableHp: Number(
      payload.claimableHp ??
        (payload.state === "claimable" ? (payload.nextAwardedHp ?? 0) : 0)
    ),
    claimDay: payload.claimDay ?? null,
    claimed: Boolean(payload.claimed),
    dailyMaxHp: Number(payload.dailyMaxHp ?? DAILY_HP_TASK_COUNT * perTaskHp),
    earnedHp: Number(payload.earnedHp ?? payload.awardedHp ?? 1),
    eligible: Boolean(payload.eligible),
    excluded: Boolean(payload.excluded),
    history: Array.isArray(payload.history) ? payload.history : [],
    isUltra: Boolean(payload.isUltra),
    justClaimed: Boolean(payload.justClaimed),
    leaderboardRefreshed: Boolean(payload.leaderboardRefreshed),
    newBalance:
      typeof payload.newBalance === "number" ? payload.newBalance : null,
    nextAwardedHp: Number(
      payload.nextAwardedHp ??
        Number(payload.baseHp ?? 1) + Number(payload.bonusHp ?? 0)
    ),
    nextResetAt: payload.nextResetAt ?? null,
    nextStep,
    perTaskHp,
    progress,
    reason: payload.reason ?? null,
    receivedAtMs,
    resetInSeconds: resolveResetInSeconds(payload),
    state: resolveState(payload),
    step: Number(payload.step ?? progress),
    stockTradeStatus:
      typeof payload.stockTradeStatus === "string"
        ? payload.stockTradeStatus
        : null,
    syncRan: Boolean(payload.syncRan),
    syncStatus: payload.syncStatus ?? "skipped",
    tasks: normalizeTasks(payload.tasks),
    todayHp: Number(
      payload.todayHp ?? (payload.claimed ? (payload.awardedHp ?? 0) : 0)
    ),
    topUp: Boolean(payload.topUp),
    totalHp: Number(payload.totalHp ?? 0)
  };
};

/**
 * `refresh` asks the function to look for today's on-chain evidence before it
 * answers, so a just-paid action shows up without waiting for the 5-minute sync.
 */
export const fetchDailyHpClaimStatus = (
  options: { refresh?: boolean } = {}
): Promise<DailyHpClaimStatus> =>
  requestDailyHpClaim({
    action: "status",
    refresh: options.refresh === true || consumeRefreshRequest()
  });

export const claimDailyHp = (): Promise<DailyHpClaimStatus> =>
  requestDailyHpClaim({ action: "claim" });

/**
 * Reports a filled stock trade so the server can verify it on Base and mark
 * today's stock-trade task. The answer is a fresh status, like a status read.
 */
export const reportDailyHpStockTrade = (
  txHash: string
): Promise<DailyHpClaimStatus> =>
  requestDailyHpClaim({ action: "stock_trade", txHash });

const STOCK_TRADE_REPORT_MAX_ATTEMPTS = 3;
const STOCK_TRADE_REPORT_RETRY_BASE_MS = 2_500;

/**
 * Retries transient `lookup_failed` / network errors after a stock trade so
 * Base RPC indexing lag right after confirmation does not drop the daily task.
 */
export const reportDailyHpStockTradeWithRetry = async (
  txHash: string,
  options: {
    maxAttempts?: number;
    retryDelayMs?: number;
    report?: (hash: string) => Promise<DailyHpClaimStatus>;
  } = {}
): Promise<DailyHpClaimStatus> => {
  const maxAttempts = Math.max(
    1,
    options.maxAttempts ?? STOCK_TRADE_REPORT_MAX_ATTEMPTS
  );
  const retryDelayMs = options.retryDelayMs ?? STOCK_TRADE_REPORT_RETRY_BASE_MS;
  const report = options.report ?? reportDailyHpStockTrade;

  let lastStatus: DailyHpClaimStatus | null = null;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const status = await report(txHash);
      lastStatus = status;

      if (status.stockTradeStatus !== "lookup_failed") {
        return status;
      }
    } catch (error) {
      lastError = error;
    }

    if (attempt < maxAttempts) {
      await new Promise((resolve) =>
        setTimeout(resolve, retryDelayMs * attempt)
      );
    }
  }

  if (lastStatus) {
    return lastStatus;
  }

  throw (
    lastError ?? new DailyHpClaimRequestError("Failed to report stock trade")
  );
};
