import type { PublicClient } from "viem";
import { encodeErrorResult, parseAbi } from "viem";
import { describe, expect, it, vi } from "vitest";
import {
  assertLensAccountBatchSimulates,
  isSocialPaymentBatchSimulationError,
  isUnpayableSimulationError,
  simulateLensAccountBatch
} from "@/helpers/pendingSocialPaymentFee/simulateSocialPaymentBatch";

const ABI = parseAbi([
  "error DoesNotExist()",
  "error WrongValue(uint256 a, uint256 b)"
]);

const LENS_ACCOUNT = "0x1001000000000000000000000000000000000001" as const;
const FROM = "0x1006000000000000000000000000000000000006" as const;

const buildClient = (call: () => Promise<unknown>) =>
  ({ call: vi.fn(call) }) as unknown as PublicClient;

const revertData = (name: string, args?: readonly unknown[]) =>
  encodeErrorResult({ abi: ABI, args: args as never, errorName: name });

describe("simulateLensAccountBatch", () => {
  it("reports ok when the batch simulates", async () => {
    const publicClient = buildClient(() => Promise.resolve({ data: "0x" }));

    await expect(
      simulateLensAccountBatch({
        data: "0xdeadbeef",
        from: FROM,
        publicClient,
        to: LENS_ACCOUNT
      })
    ).resolves.toEqual({ ok: true });
  });

  it("decodes a deterministic revert", async () => {
    const publicClient = buildClient(() =>
      Promise.reject({ cause: { data: revertData("DoesNotExist") } })
    );

    const result = await simulateLensAccountBatch({
      data: "0xdeadbeef",
      from: FROM,
      publicClient,
      to: LENS_ACCOUNT
    });

    expect(result.ok).toBe(false);
    if (result.ok || result.reason !== "revert") {
      throw new Error("expected a revert result");
    }
    expect(result.revert.label).toBe("DoesNotExist");
    expect(result.revert.blocksSend).toBe(true);
  });

  it("treats a transport error as inconclusive", async () => {
    const publicClient = buildClient(() =>
      Promise.reject(new Error("rpc unavailable"))
    );

    await expect(
      simulateLensAccountBatch({
        data: "0xdeadbeef",
        from: FROM,
        publicClient,
        to: LENS_ACCOUNT
      })
    ).resolves.toEqual({ ok: false, reason: "transport" });
  });

  it("skips without a signer", async () => {
    const publicClient = buildClient(() => Promise.resolve({ data: "0x" }));

    await expect(
      simulateLensAccountBatch({
        data: "0xdeadbeef",
        publicClient,
        to: LENS_ACCOUNT
      })
    ).resolves.toEqual({ ok: false, reason: "no_signer" });
    expect(publicClient.call).not.toHaveBeenCalled();
  });
});

describe("assertLensAccountBatchSimulates", () => {
  const input = {
    data: "0xdeadbeef" as const,
    from: FROM,
    label: "execute-only",
    to: LENS_ACCOUNT
  };

  it("throws a blocking simulation error when the batch can never succeed", async () => {
    const publicClient = buildClient(() =>
      Promise.reject({ cause: { data: revertData("DoesNotExist") } })
    );

    const error = await assertLensAccountBatchSimulates({
      ...input,
      publicClient
    }).catch((caught: unknown) => caught);

    expect(isSocialPaymentBatchSimulationError(error)).toBe(true);
    expect(isUnpayableSimulationError(error)).toBe(true);
  });

  it("does not throw when the revert is recoverable by the send path", async () => {
    const publicClient = buildClient(() =>
      Promise.reject({ data: "0xdd85aebc" })
    );

    await expect(
      assertLensAccountBatchSimulates({ ...input, publicClient })
    ).resolves.toBeUndefined();
  });

  it("does not throw on an inconclusive simulation", async () => {
    const publicClient = buildClient(() =>
      Promise.reject(new Error("timeout"))
    );

    await expect(
      assertLensAccountBatchSimulates({ ...input, publicClient })
    ).resolves.toBeUndefined();
  });
});
