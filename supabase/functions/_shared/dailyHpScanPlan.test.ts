import { describe, expect, it } from "vitest";
import {
  DAILY_HP_SCAN_CHUNK_SIZE,
  hasDailyHpScanBudget,
  isDailyHpChunkBeforeDayStart,
  isDailyHpEvidenceRow,
  nextDailyHpScanChunk,
  resolveDailyHpHpRecipient,
  resolveDailyHpScanRemainingMs
} from "./dailyHpScanPlan";

describe("nextDailyHpScanChunk", () => {
  it("walks a full window backwards", () => {
    expect(nextDailyHpScanChunk(10_000n)).toEqual({
      fromBlock: 10_000n - DAILY_HP_SCAN_CHUNK_SIZE + 1n,
      toBlock: 10_000n
    });
  });

  it("clamps at genesis instead of going negative", () => {
    expect(nextDailyHpScanChunk(10n)).toEqual({
      fromBlock: 0n,
      toBlock: 10n
    });
  });

  it("handles a non-positive head block", () => {
    expect(nextDailyHpScanChunk(0n)).toEqual({ fromBlock: 0n, toBlock: 0n });
    expect(nextDailyHpScanChunk(-5n)).toEqual({ fromBlock: 0n, toBlock: 0n });
  });

  it("falls back to the default size for invalid input", () => {
    expect(nextDailyHpScanChunk(5_000n, 0n)).toEqual({
      fromBlock: 5_000n - DAILY_HP_SCAN_CHUNK_SIZE + 1n,
      toBlock: 5_000n
    });
  });
});

describe("isDailyHpChunkBeforeDayStart", () => {
  it("stops on a window that starts before 00:00 UTC", () => {
    expect(isDailyHpChunkBeforeDayStart(100, 200)).toBe(true);
  });

  it("keeps going while the window is inside the day", () => {
    expect(isDailyHpChunkBeforeDayStart(300, 200)).toBe(false);
  });

  it("treats an unknown timestamp as inside the day", () => {
    expect(isDailyHpChunkBeforeDayStart(null, 200)).toBe(false);
    expect(isDailyHpChunkBeforeDayStart(Number.NaN, 200)).toBe(false);
  });
});

describe("scan budget", () => {
  it("reports the remaining window", () => {
    expect(resolveDailyHpScanRemainingMs(1_500, 1_000)).toBe(500);
    expect(resolveDailyHpScanRemainingMs(1_500, 2_000)).toBe(0);
  });

  it("stops once the deadline passed", () => {
    expect(hasDailyHpScanBudget(1_500, 1_499)).toBe(true);
    expect(hasDailyHpScanBudget(1_500, 1_500)).toBe(false);
  });
});

describe("resolveDailyHpHpRecipient", () => {
  it("credits the author for a paid post", () => {
    expect(
      resolveDailyHpHpRecipient({
        action_type: 0,
        payer_address: "0xABC",
        payout_author_address: "0xDEF"
      })
    ).toBe("0xdef");
  });

  it("credits the payer for a comment, repost or quote", () => {
    for (const actionType of [1, 2, 3]) {
      expect(
        resolveDailyHpHpRecipient({
          action_type: actionType,
          payer_address: "0xABC",
          payout_author_address: "0xDEF"
        })
      ).toBe("0xabc");
    }
  });
});

describe("isDailyHpEvidenceRow", () => {
  const account = "0x1111111111111111111111111111111111111111";

  it("accepts a comment paid by the account", () => {
    expect(
      isDailyHpEvidenceRow(
        {
          action_type: 1,
          payer_address: account,
          payout_author_address: "0x2222222222222222222222222222222222222222"
        },
        account.toUpperCase()
      )
    ).toBe(true);
  });

  it("accepts a post paid to the account", () => {
    expect(
      isDailyHpEvidenceRow(
        {
          action_type: 0,
          payer_address: "0x2222222222222222222222222222222222222222",
          payout_author_address: account
        },
        account
      )
    ).toBe(true);
  });

  it("ignores a payment the account made to someone else's post", () => {
    expect(
      isDailyHpEvidenceRow(
        {
          action_type: 0,
          payer_address: account,
          payout_author_address: "0x2222222222222222222222222222222222222222"
        },
        account
      )
    ).toBe(false);
  });

  it("ignores V2 post_rule SharesDistributed interactions received on the account's post", () => {
    for (const actionType of [1, 2, 3]) {
      expect(
        isDailyHpEvidenceRow(
          {
            action_type: actionType,
            payer_address: account,
            payout_author_address: account,
            payout_role: "author",
            source: "post_rule"
          },
          account
        )
      ).toBe(false);
    }
  });

  it("ignores group-owner rows and unmapped action types", () => {
    expect(
      isDailyHpEvidenceRow(
        {
          action_type: 1,
          payer_address: account,
          payout_author_address: account,
          payout_role: "group_owner"
        },
        account
      )
    ).toBe(false);

    expect(
      isDailyHpEvidenceRow(
        {
          action_type: 4,
          payer_address: account,
          payout_author_address: account
        },
        account
      )
    ).toBe(false);
  });
});
