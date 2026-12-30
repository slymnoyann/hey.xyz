import type { Address, Hex, PublicClient } from "viem";
import { formatUnknownErrorForLog } from "@/helpers/evmRevertExplanation";
import {
  type DecodedSocialPaymentRevert,
  decodeSocialPaymentRevert,
  isUnpayableSocialPaymentRevert
} from "@/helpers/socialPaymentRevert";

const SIMULATE_LOG = "[Hey SocialPaymentBatch: simulate]";

export class SocialPaymentBatchSimulationError extends Error {
  readonly blocksSend: boolean;
  readonly revertData?: Hex;
  readonly revertLabel: string;
  readonly revertNote?: string;

  constructor(revert: DecodedSocialPaymentRevert) {
    super(`Social payment batch would revert: ${revert.label}`);
    this.name = "SocialPaymentBatchSimulationError";
    this.blocksSend = revert.blocksSend;
    this.revertData = revert.selector;
    this.revertLabel = revert.label;
    this.revertNote = revert.note;
  }
}

export const isSocialPaymentBatchSimulationError = (
  error: unknown
): error is SocialPaymentBatchSimulationError =>
  error instanceof SocialPaymentBatchSimulationError;

/** Simulation proved the fee is not owed (deleted thread root, unlisted feed). */
export const isUnpayableSimulationError = (error: unknown): boolean =>
  isSocialPaymentBatchSimulationError(error) &&
  isUnpayableSocialPaymentRevert(error.revertLabel);

export type SocialPaymentBatchSimulationResult =
  | { ok: true }
  | { ok: false; reason: "no_signer" | "transport" }
  | { ok: false; reason: "revert"; revert: DecodedSocialPaymentRevert };

interface SimulateLensAccountBatchInput {
  data: Hex;
  /** Signer that will submit the batch; the Lens account checks it on-chain. */
  from?: Address;
  publicClient: PublicClient;
  to: Address;
}

/**
 * Read-only `eth_call` of the exact batch before it leaves the client. Catches
 * deterministic reverts locally instead of paying for an Orb round-trip (or a
 * sponsored transaction that can only fail) to learn the same thing.
 */
export const simulateLensAccountBatch = async (
  input: SimulateLensAccountBatchInput
): Promise<SocialPaymentBatchSimulationResult> => {
  if (!input.from) {
    return { ok: false, reason: "no_signer" };
  }

  try {
    await input.publicClient.call({
      account: input.from,
      data: input.data,
      to: input.to
    });

    return { ok: true };
  } catch (error) {
    const revert = decodeSocialPaymentRevert(error);

    if (!revert) {
      console.warn(`${SIMULATE_LOG} pre-flight inconclusive`, {
        from: input.from,
        to: input.to,
        ...formatUnknownErrorForLog(error)
      });
      return { ok: false, reason: "transport" };
    }

    return { ok: false, reason: "revert", revert };
  }
};

/**
 * Public read-only helper used before sending: logs the decoded reason and
 * throws when no retry can help, so callers never reach Orb with a dead batch.
 */
export const assertLensAccountBatchSimulates = async (
  input: SimulateLensAccountBatchInput & { label: string }
): Promise<void> => {
  const simulation = await simulateLensAccountBatch(input);

  if (simulation.ok) {
    console.info(`${SIMULATE_LOG} pre-flight ok`, {
      from: input.from,
      label: input.label
    });
    return;
  }

  if (simulation.reason !== "revert") {
    return;
  }

  const { revert } = simulation;

  console.warn(`${SIMULATE_LOG} pre-flight reverted`, {
    args: revert.args?.map((value) =>
      typeof value === "bigint" ? value.toString() : value
    ),
    blocksSend: revert.blocksSend,
    from: input.from,
    label: input.label,
    note: revert.note,
    revertLabel: revert.label,
    selector: revert.selector
  });

  if (revert.blocksSend) {
    throw new SocialPaymentBatchSimulationError(revert);
  }
};
