import { encodeErrorResult, parseAbi } from "viem";
import { describe, expect, it } from "vitest";
import {
  decodeSocialPaymentRevert,
  isAlreadySettledRevert,
  isPermanentSocialPaymentRevert,
  isUnpayableSocialPaymentRevert
} from "@/helpers/socialPaymentRevert";

const ABI = parseAbi([
  "error DoesNotExist()",
  "error WrongValue(uint256 sent, uint256 expected)",
  "error AlreadyPrepaid()",
  "error AlreadyExists()"
]);

const revertError = (signature: string, args?: readonly unknown[]): Error => {
  const error = new Error("execution reverted") as Error & {
    cause?: unknown;
  };
  error.cause = {
    data: encodeErrorResult({
      abi: ABI,
      args: args as never,
      errorName: signature
    })
  };

  return error;
};

describe("decodeSocialPaymentRevert", () => {
  it("names DoesNotExist and blocks the send", () => {
    const decoded = decodeSocialPaymentRevert(revertError("DoesNotExist"));

    expect(decoded?.label).toBe("DoesNotExist");
    expect(decoded?.blocksSend).toBe(true);
    expect(decoded?.note).toContain("thread root");
    expect(isPermanentSocialPaymentRevert(decoded?.label ?? "")).toBe(true);
    expect(isUnpayableSocialPaymentRevert(decoded?.label ?? "")).toBe(true);
  });

  it("keeps WrongValue arguments for the log", () => {
    const decoded = decodeSocialPaymentRevert(
      revertError("WrongValue", [20n * 10n ** 15n, 30n * 10n ** 15n])
    );

    expect(decoded?.label).toBe("WrongValue");
    expect(decoded?.args).toEqual([20n * 10n ** 15n, 30n * 10n ** 15n]);
    expect(decoded?.blocksSend).toBe(true);
    expect(isUnpayableSocialPaymentRevert(decoded?.label ?? "")).toBe(false);
  });

  it("does not block on a duplicate configure revert", () => {
    const decoded = decodeSocialPaymentRevert({
      data: "0xdd85aebc"
    } as unknown);

    expect(decoded?.blocksSend).toBe(false);
  });

  it("returns null when the error carries no revert payload", () => {
    expect(decodeSocialPaymentRevert(new Error("network down"))).toBeNull();
  });
});

describe("isAlreadySettledRevert", () => {
  it("recognises an already prepaid revert", () => {
    expect(isAlreadySettledRevert(revertError("AlreadyPrepaid"))).toBe(true);
  });

  it("recognises an already exists revert", () => {
    expect(isAlreadySettledRevert(revertError("AlreadyExists"))).toBe(true);
  });

  it("ignores a fee that still has to be paid", () => {
    expect(isAlreadySettledRevert(revertError("DoesNotExist"))).toBe(false);
  });
});
