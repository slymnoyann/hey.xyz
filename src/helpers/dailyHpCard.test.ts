import { describe, expect, it } from "vitest";
import {
  resolveCardEarnedHp,
  resolveClaimsToBonus,
  resolveCountdown,
  resolveCountdownDisplay,
  resolveStampTileStates
} from "@/helpers/dailyHpCard";

describe("dailyHpCard", () => {
  it("marks filled, next and empty tiles for a 3/7 card", () => {
    expect(resolveStampTileStates(3)).toEqual([
      "filled",
      "filled",
      "filled",
      "next",
      "empty",
      "empty",
      "empty"
    ]);
  });

  it("animates only the step that just landed", () => {
    expect(resolveStampTileStates(3, 3)).toEqual([
      "filled",
      "filled",
      "justFilled",
      "next",
      "empty",
      "empty",
      "empty"
    ]);
    expect(resolveStampTileStates(3, 5)).toEqual([
      "filled",
      "filled",
      "filled",
      "next",
      "empty",
      "empty",
      "empty"
    ]);
  });

  it("fills the seventh bonus tile when the card completes", () => {
    expect(resolveStampTileStates(7, 7)).toEqual([
      "filled",
      "filled",
      "filled",
      "filled",
      "filled",
      "filled",
      "justFilled"
    ]);
  });

  it("clamps progress to the seven-step range", () => {
    expect(resolveStampTileStates(-2)).toEqual([
      "next",
      "empty",
      "empty",
      "empty",
      "empty",
      "empty",
      "empty"
    ]);
    expect(resolveStampTileStates(9)).toEqual([
      "filled",
      "filled",
      "filled",
      "filled",
      "filled",
      "filled",
      "filled"
    ]);
  });

  it("adds the flat +7 bonus only on the seventh claim", () => {
    expect(resolveCardEarnedHp(3, 1)).toBe(3);
    expect(resolveCardEarnedHp(6, 1)).toBe(6);
    expect(resolveCardEarnedHp(7, 1)).toBe(14);
    expect(resolveCardEarnedHp(7, 2)).toBe(21);
  });

  it("counts down from the server delta and the moment it arrived", () => {
    const window = { receivedAtMs: 1_000, resetSeconds: 10_984 };

    expect(resolveCountdown(window, 1_000)).toEqual({
      hours: "03",
      isComplete: false,
      minutes: "03",
      seconds: "04",
      totalSeconds: 10_984
    });
    expect(resolveCountdown(window, 10_985_000)).toEqual({
      hours: "00",
      isComplete: true,
      minutes: "00",
      seconds: "00",
      totalSeconds: 0
    });
  });

  it("never relies on the device clock", () => {
    const window = { receivedAtMs: 500, resetSeconds: 60 };

    // A monotonic reading, so a device clock set years off changes nothing.
    expect(resolveCountdown(window, 60_500).totalSeconds).toBe(0);
    expect(resolveCountdown(window, 30_500).totalSeconds).toBe(30);
  });

  it("treats a missing reset as complete", () => {
    expect(resolveCountdown(null, Date.now())).toEqual({
      hours: "00",
      isComplete: true,
      minutes: "00",
      seconds: "00",
      totalSeconds: 0
    });
  });

  it("shows hours until the last hour, then seconds", () => {
    const window = { receivedAtMs: 0, resetSeconds: 20_520 };

    expect(resolveCountdownDisplay(resolveCountdown(window, 0)).unit).toBe(
      "hours"
    );
    expect(
      resolveCountdownDisplay(
        resolveCountdown({ receivedAtMs: 0, resetSeconds: 3_599 }, 0)
      ).unit
    ).toBe("seconds");
    expect(
      resolveCountdownDisplay(
        resolveCountdown({ receivedAtMs: 0, resetSeconds: 0 }, 0)
      ).unit
    ).toBe("ready");
  });

  it("counts the stamps still missing before the bonus", () => {
    expect(resolveClaimsToBonus(0)).toBe(7);
    expect(resolveClaimsToBonus(4)).toBe(3);
    expect(resolveClaimsToBonus(7)).toBe(0);
  });
});

import { dailyProgress } from "./dailyHpCard";
import { normalizeTasks } from "./supabase/dailyHpClaim";

describe("daily tasks and seventh stamp", () => {
  it.each([
    [1, 1, 8],
    [1, 5, 12],
    [2, 5, 17]
  ])("shows %i HP per task after %i claims", (perTaskHp, count, todayHp) => {
    const tasks = normalizeTasks(null).map((task, i) => ({
      ...task,
      claimed: i < count,
      done: i < count
    }));
    expect(
      dailyProgress({
        claimableHp: 0,
        claimed: true,
        perTaskHp,
        progress: 7,
        tasks,
        todayHp
      })
    ).toMatchObject({
      bonus: 7,
      done: count,
      taskHp: count * perTaskHp,
      total: todayHp
    });
  });
  it("keeps a pending seventh bonus out of task earnings", () => {
    const tasks = normalizeTasks(null).map((task, i) => ({
      ...task,
      done: i === 0
    }));
    expect(
      dailyProgress({
        claimableHp: 8,
        claimed: false,
        perTaskHp: 1,
        progress: 6,
        tasks,
        todayHp: 0
      })
    ).toMatchObject({ bonus: 0, claimable: 8, done: 1, earned: 1, total: 0 });
  });
});
