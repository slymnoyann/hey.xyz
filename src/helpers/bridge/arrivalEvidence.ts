import type { Address } from "viem";
import {
  arrivalsOf,
  type BridgeLeg,
  type BridgeRecord,
  type BridgeTransfer
} from "@/helpers/bridge/transferRecord";

/** A little less counts as well: a fee may be paid there in the meantime. */
const ENOUGH_PERCENT = 98n;
/** Another transfer to the same place this close cannot be told from this one. */
const APART_MS = 60 * 60_000;

const UINT_PATTERN = /^\d+$/;

/** Null for each network that does not answer. */
const readHoldings = async (
  legs: readonly BridgeLeg[],
  recipient: string
): Promise<(bigint | null)[]> => {
  const { readTokenBalance } = await import(
    "@/helpers/bridge/readTokenBalance"
  );

  return Promise.all(
    legs.map(({ chainId, tokenAddress }) =>
      readTokenBalance({
        account: recipient as Address,
        chainId,
        tokenAddress: tokenAddress as Address
      }).catch(() => null)
    )
  );
};

/**
 * What the recipient holds at each end before the money is sent. Asked for while
 * the wallet is open. An answer that comes late may already count what arrived:
 * then it proves nothing, but it never proves too much.
 */
export const readHoldingsBefore = async (
  transfer: Pick<BridgeTransfer, "others" | "recipient" | "to">
): Promise<Pick<BridgeTransfer, "others" | "to">> => {
  const legs = arrivalsOf(transfer);
  const holdings = await readHoldings(legs, transfer.recipient);
  const [to, ...others] = legs.map((leg, index) => {
    const holding = holdings[index];

    return holding === null ? leg : { ...leg, before: holding.toString() };
  });

  return transfer.others ? { others, to } : { to };
};

const isSamePlace = (left: BridgeRecord, right: BridgeRecord): boolean =>
  left.recipient.toLowerCase() === right.recipient.toLowerCase() &&
  arrivalsOf(left).some((a) =>
    arrivalsOf(right).some(
      (b) =>
        a.chainId === b.chainId &&
        a.tokenAddress.toLowerCase() === b.tokenAddress.toLowerCase()
    )
  );

/** Whether what turns up there can only be this transfer. */
const isOnlyOne = (
  record: BridgeRecord,
  all: readonly BridgeRecord[]
): boolean =>
  !all.some(
    (other) =>
      other.id !== record.id &&
      other.sentAt > record.sentAt - APART_MS &&
      isSamePlace(record, other)
  );

/**
 * The money is there, whatever its carrier says: the recipient has that much
 * more than before it was sent, on every network it was to go to.
 */
export const hasArrived = async (
  record: BridgeRecord,
  all: readonly BridgeRecord[]
): Promise<boolean> => {
  const legs = arrivalsOf(record);

  if (
    !(
      legs.every(({ before }) => before && UINT_PATTERN.test(before)) &&
      isOnlyOne(record, all)
    )
  ) {
    return false;
  }

  const holdings = await readHoldings(legs, record.recipient);

  return legs.every((leg, index) => {
    const holding = holdings[index];
    const least = BigInt(
      index === 0 && record.minimum && UINT_PATTERN.test(record.minimum)
        ? record.minimum
        : leg.amount
    );

    return (
      holding !== null &&
      least > 0n &&
      (holding - BigInt(leg.before ?? 0)) * 100n >= least * ENOUGH_PERCENT
    );
  });
};
