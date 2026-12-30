import { describe, expect, it } from "vitest";
import {
  groupEarningsByDay,
  lastEarningsDays,
  sumEarnings,
  wholeEarningsDays
} from "@/helpers/walletActivity/earningsByDay";

const at = (day: number, hour: number) =>
  new Date(2026, 11, day, hour, 30).getTime();
const payment = (timestamp: number, amountWei: bigint) => ({
  amountWei,
  hash: "0x1",
  id: String(timestamp),
  timestamp
});

const PAYMENTS = [
  payment(at(26, 21), 3n),
  payment(at(26, 0), 2n),
  payment(at(25, 23), 5n),
  payment(at(22, 12), 40n)
];

describe("groupEarningsByDay", () => {
  it("cuts the list at the reader's midnight and adds each day up", () => {
    const days = groupEarningsByDay(PAYMENTS);

    expect(days.map((day) => new Date(day.start).getDate())).toEqual([
      26, 25, 22
    ]);
    expect(days.map((day) => day.items.length)).toEqual([2, 1, 1]);
    expect(days.map((day) => day.totalWei)).toEqual([5n, 5n, 40n]);
  });

  it("has nothing to say about nothing", () => {
    expect(groupEarningsByDay([])).toEqual([]);
  });
});

describe("wholeEarningsDays", () => {
  const days = groupEarningsByDay(PAYMENTS);

  it("leaves out the day the reading stopped in", () => {
    expect(
      wholeEarningsDays(days, at(25, 9)).map((day) => day.items.length)
    ).toEqual([2]);
  });

  it("shows them all once there is nothing left to read", () => {
    expect(wholeEarningsDays(days, undefined)).toHaveLength(3);
  });
});

describe("lastEarningsDays", () => {
  it("runs up to today and keeps the empty days", () => {
    const week = lastEarningsDays(groupEarningsByDay(PAYMENTS), 7, at(26, 22));

    expect(week.map((day) => new Date(day.start).getDate())).toEqual([
      20, 21, 22, 23, 24, 25, 26
    ]);
    expect(week.map((day) => day.totalWei)).toEqual([
      0n,
      0n,
      40n,
      0n,
      0n,
      5n,
      5n
    ]);
    expect(sumEarnings(week)).toBe(50n);
  });
});
