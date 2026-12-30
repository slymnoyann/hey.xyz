import type { DailyHpClaimStatus } from "./supabase/dailyHpClaim";
export type DailyHpStampState = "empty" | "next" | "filled" | "justFilled";

export interface DailyHpCelebration {
  cardCompleted: boolean;
  earnedHp: number;
  step: number;
  /** HP added to an earlier claim of the same day; the card did not move. */
  topUp?: boolean;
}

export interface DailyHpCountdown {
  hours: string;
  isComplete: boolean;
  minutes: string;
  seconds: string;
  totalSeconds: number;
}

/**
 * The reset is measured on the server, so the client only needs the delta it
 * was told and the moment it arrived. `receivedAtMs` is a `performance.now()`
 * reading: monotonic, so a wrong device clock or a clock jump cannot move it.
 */
export interface DailyHpResetWindow {
  receivedAtMs: number;
  resetSeconds: number;
}

export type DailyHpCountdownUnit = "hours" | "ready" | "seconds";

export interface DailyHpCountdownDisplay {
  hours: number;
  minutes: number;
  unit: DailyHpCountdownUnit;
}

export const DAILY_HP_CARD_STEPS = 7;

export const DAILY_HP_BONUS_HP = 7;

const clampProgress = (progress: number): number =>
  Math.max(0, Math.min(DAILY_HP_CARD_STEPS, Math.trunc(progress)));

/**
 * Maps the card's ordered 1..7 steps to tile states. `justFilledStep` is only
 * set for the claim that just succeeded, so reopening the modal never replays
 * the stamp animation.
 */
export const resolveStampTileStates = (
  progress: number,
  justFilledStep: number | null = null
): DailyHpStampState[] => {
  const filled = clampProgress(progress);

  return Array.from({ length: DAILY_HP_CARD_STEPS }, (_, index) => {
    const step = index + 1;

    if (step <= filled) {
      return step === justFilledStep ? "justFilled" : "filled";
    }

    if (step === filled + 1) {
      return "next";
    }

    return "empty";
  });
};

/** Stamps still missing before the flat +7 bonus lands. */
export const resolveClaimsToBonus = (progress: number): number =>
  DAILY_HP_CARD_STEPS - clampProgress(progress);

const padTime = (value: number): string =>
  String(Math.max(0, Math.trunc(value))).padStart(2, "0");

const completedCountdown: DailyHpCountdown = {
  hours: "00",
  isComplete: true,
  minutes: "00",
  seconds: "00",
  totalSeconds: 0
};

export const resolveCountdown = (
  resetWindow: DailyHpResetWindow | null,
  nowMs: number
): DailyHpCountdown => {
  if (!resetWindow) {
    return completedCountdown;
  }

  const elapsedSeconds = (nowMs - resetWindow.receivedAtMs) / 1000;
  const totalSeconds = Math.max(
    0,
    Math.floor(resetWindow.resetSeconds - elapsedSeconds)
  );

  return {
    hours: padTime(Math.floor(totalSeconds / 3600)),
    isComplete: totalSeconds === 0,
    minutes: padTime(Math.floor((totalSeconds % 3600) / 60)),
    seconds: padTime(totalSeconds % 60),
    totalSeconds
  };
};

/**
 * Hours and minutes carry the wait until the last hour; after that the seconds
 * are what make the countdown feel alive.
 */
export const resolveCountdownDisplay = (
  countdown: DailyHpCountdown
): DailyHpCountdownDisplay => {
  const hours = Math.floor(countdown.totalSeconds / 3600);
  const minutes = Math.floor((countdown.totalSeconds % 3600) / 60);

  if (countdown.isComplete) {
    return { hours, minutes, unit: "ready" };
  }

  return { hours, minutes, unit: hours > 0 ? "hours" : "seconds" };
};

/** HP earned in the current card, including the flat +7 completion bonus. */
export const resolveCardEarnedHp = (
  progress: number,
  baseHp: number
): number => {
  const filled = clampProgress(progress);

  return (
    filled * Math.max(1, baseHp) +
    (filled === DAILY_HP_CARD_STEPS ? DAILY_HP_BONUS_HP : 0)
  );
};

/** Only the server total is authoritative. bonusHp is for the NEXT stamp. */
export const dailyProgress = (
  status: Pick<
    DailyHpClaimStatus,
    "tasks" | "claimed" | "progress" | "todayHp" | "claimableHp" | "perTaskHp"
  >
) => {
  const done = status.tasks.filter((task) => task.done).length;
  const paid = status.tasks.filter((task) => task.claimed).length;
  const bonus =
    status.claimed && status.progress === DAILY_HP_CARD_STEPS
      ? Math.min(status.todayHp, DAILY_HP_BONUS_HP)
      : 0;
  const taskHp = status.todayHp - bonus;
  return {
    bonus,
    claimable: status.claimableHp,
    done,
    earned: taskHp + (done - paid) * status.perTaskHp,
    paid,
    taskHp,
    total: status.todayHp
  };
};
