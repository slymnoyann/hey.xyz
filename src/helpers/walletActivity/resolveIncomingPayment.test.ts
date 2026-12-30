import { describe, expect, it } from "vitest";
import { CONTRACTS } from "@/data/contracts";
import { resolveIncomingPayment } from "@/helpers/walletActivity/resolveIncomingPayment";
import type { ExplorerInternalTransaction } from "@/helpers/walletActivity/types";

const ACCOUNT = "0x1005000000000000000000000000000000000005";
const RULE = CONTRACTS.socialPaymentPostRule;

const transfer = (
  overrides: Partial<ExplorerInternalTransaction>
): ExplorerInternalTransaction => ({
  callType: "call",
  from: RULE,
  index: "0",
  isError: "0",
  timeStamp: "1792447986",
  to: ACCOUNT,
  transactionHash: "0xabc",
  value: "45000000000000000",
  ...overrides
});

describe("resolveIncomingPayment", () => {
  it("keeps a payment into the account", () => {
    expect(resolveIncomingPayment(transfer({}), ACCOUNT)).toEqual({
      amountWei: 45_000_000_000_000_000n,
      hash: "0xabc",
      id: "0xabc:0",
      timestamp: 1_792_447_986_000
    });
  });

  it("matches the account address case-insensitively", () => {
    expect(
      resolveIncomingPayment(transfer({ to: ACCOUNT.toUpperCase() }), ACCOUNT)
    ).not.toBeNull();
  });

  it("drops outgoing payments", () => {
    expect(
      resolveIncomingPayment(
        transfer({ from: ACCOUNT, to: RULE, value: "90000000000000000" }),
        ACCOUNT
      )
    ).toBeNull();
  });

  it("drops valueless calls", () => {
    expect(
      resolveIncomingPayment(transfer({ value: "0" }), ACCOUNT)
    ).toBeNull();
    expect(
      resolveIncomingPayment(transfer({ value: undefined }), ACCOUNT)
    ).toBe(null);
  });

  it("drops reverted transfers", () => {
    expect(
      resolveIncomingPayment(transfer({ isError: "1" }), ACCOUNT)
    ).toBeNull();
  });

  it("drops rows without a transaction hash", () => {
    expect(
      resolveIncomingPayment(transfer({ transactionHash: undefined }), ACCOUNT)
    ).toBeNull();
  });

  it("drops inbound transfers that are not paid by the social payment rule", () => {
    expect(
      resolveIncomingPayment(
        transfer({ from: "0x1006000000000000000000000000000000000006" }),
        ACCOUNT
      )
    ).toBeNull();
    expect(resolveIncomingPayment(transfer({ from: undefined }), ACCOUNT)).toBe(
      null
    );
  });

  it("matches the payout sender case-insensitively", () => {
    expect(
      resolveIncomingPayment(transfer({ from: RULE.toLowerCase() }), ACCOUNT)
    ).not.toBeNull();
  });

  it("keeps separate payouts of the same transaction apart", () => {
    const first = resolveIncomingPayment(transfer({ index: "148" }), ACCOUNT);
    const second = resolveIncomingPayment(transfer({ index: "151" }), ACCOUNT);

    expect(first?.id).toBe("0xabc:148");
    expect(second?.id).toBe("0xabc:151");
  });

  it("falls back to now when the timestamp is unreadable", () => {
    const item = resolveIncomingPayment(
      transfer({ timeStamp: "abc" }),
      ACCOUNT
    );

    expect(item?.timestamp).toBeGreaterThan(0);
  });
});
