import { hasArrived } from "@/helpers/bridge/arrivalEvidence";
import {
  type BridgeTransferStatus,
  readBridgeTransferStatus
} from "@/helpers/bridge/transfer";
import {
  type BridgeRecord,
  isSettledOnSend
} from "@/helpers/bridge/transferRecord";
import { onPageReturn } from "@/helpers/onPageReturn";
import { bridgeTransferStore } from "@/store/persisted/useBridgeTransferStore";

/** Some routes land within two seconds: worth looking often at first. */
const EAGER_MS = 20_000;
const EAGER_POLL_MS = 1500;
const POLL_MS = 4000;
/** After this long the next minute makes no difference. */
const PATIENT_MS = 10 * 60_000;
const PATIENT_POLL_MS = 20_000;
/** Nobody waits for it any more, and no provider will have news. */
const STALE_MS = 24 * 60 * 60_000;
/** With a longer silence before the end, nobody knows when it landed. */
const MAX_BLIND_MS = 10_000;
/** Coming back is several events at once: a question this new still stands. */
const FRESH_MS = 1000;

const watched = new Set<string>();

/** Until the time is up, or someone looks again. */
const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(timer);
      stop();
      resolve();
    };
    const timer = window.setTimeout(finish, ms);
    const stop = onPageReturn(finish);
  });

/** Null where there is no answer, undefined where it is better to ask anew. */
const orWoken = <Answer>(
  question: Promise<Answer>
): Promise<Answer | null | undefined> =>
  new Promise((resolve) => {
    const askedAt = Date.now();
    const stop = onPageReturn(() => {
      if (Date.now() - askedAt > FRESH_MS) {
        stop();
        resolve(undefined);
      }
    });

    void question
      .catch(() => null)
      .then((answer) => {
        stop();
        resolve(answer);
      });
  });

const pendingRecord = (id: string): BridgeRecord | undefined =>
  bridgeTransferStore
    .getState()
    .transfers.find((record) => record.id === id && record.state === "PENDING");

const pollDelay = (ageMs: number): number =>
  (ageMs < EAGER_MS
    ? EAGER_POLL_MS
    : ageMs < PATIENT_MS
      ? POLL_MS
      : PATIENT_POLL_MS) *
  // The providers' limits are for all that is asked, not for each transfer.
  Math.max(1, watched.size);

/** When each transfer was last known to be on its way still. */
const lastSeen = new Map<string, number>();

const arrived = ({ sendingUrl }: BridgeRecord): BridgeTransferStatus => ({
  receivingUrl: null,
  sendingUrl,
  state: "DONE"
});

/** Once only, whoever finds out first. */
const finish = (id: string, status: BridgeTransferStatus): void => {
  const record = pendingRecord(id);

  if (!record) {
    return;
  }

  const now = Date.now();
  const seenAt = lastSeen.get(id);
  const isWatched = seenAt !== undefined && now - seenAt < MAX_BLIND_MS;

  bridgeTransferStore.getState().updateTransfer(id, {
    receivingUrl: status.receivingUrl,
    sendingUrl: status.sendingUrl ?? record.sendingUrl,
    state: status.state,
    tookSeconds:
      status.state === "DONE" && isWatched
        ? Math.max(1, Math.round((now - record.sentAt) / 1000))
        : null
  });
};

/**
 * Where the money is, by whoever knows first: its carrier, or what the recipient
 * holds. A carrier that lost sight of a transfer calls it "waiting" for good.
 */
const readStanding = (
  record: BridgeRecord
): Promise<BridgeTransferStatus | null> => {
  const { transfers } = bridgeTransferStore.getState();
  const carrier = readBridgeTransferStatus(record).catch(() => null);
  const evidence = hasArrived(record, transfers).catch(() => false);
  const both = Promise.all([carrier, evidence]).then(([status, isThere]) =>
    isThere && status?.state !== "DONE"
      ? { ...arrived(record), receivingUrl: status?.receivingUrl ?? null }
      : status
  );

  return Promise.race([
    both,
    carrier.then((status) => (status?.state === "DONE" ? status : both)),
    evidence.then((isThere) => (isThere ? arrived(record) : both))
  ]);
};

const watchArrival = async ({ id, sentAt }: BridgeRecord): Promise<void> => {
  for (
    let record = pendingRecord(id);
    record !== undefined;
    record = pendingRecord(id)
  ) {
    if (Date.now() - sentAt > STALE_MS) {
      bridgeTransferStore.getState().updateTransfer(id, { state: "STALE" });
      return;
    }

    const status = await orWoken(readStanding(record));

    // Cleared, or found out about in another way, in the meantime.
    if (!pendingRecord(id)) {
      return;
    }

    if (status === undefined) {
      continue;
    }

    if (status && status.state !== "PENDING") {
      finish(id, status);
      return;
    }

    const now = Date.now();

    if (status) {
      if (lastSeen.has(id)) {
        lastSeen.set(id, now);
      }

      if (status.sendingUrl !== record.sendingUrl) {
        bridgeTransferStore
          .getState()
          .updateTransfer(id, { sendingUrl: status.sendingUrl });
      }
    }

    await wait(pollDelay(now - sentAt));
  }
};

/**
 * What the network it left from says. A transaction that was reverted or
 * cancelled is news no carrier has. Within one network it is the whole story:
 * once it is through, the coins have changed hands.
 */
const watchDeparture = async ({ id }: BridgeRecord): Promise<void> => {
  const { readOriginOutcome } = await import("@/helpers/bridge/originOutcome");

  for (
    let record = pendingRecord(id);
    record !== undefined;
    record = pendingRecord(id)
  ) {
    const { from, hash, sentAt } = record;
    const outcome = await orWoken(readOriginOutcome(from.chainId, hash));

    if (!pendingRecord(id)) {
      return;
    }

    if (outcome?.isLost) {
      bridgeTransferStore.getState().updateTransfer(id, { state: "FAILED" });
      return;
    }

    if (outcome) {
      if (outcome.hash !== hash) {
        // Sped up in the wallet: the money goes on under another hash.
        bridgeTransferStore
          .getState()
          .updateTransfer(id, { hash: outcome.hash });
      }

      if (isSettledOnSend(record)) {
        finish(id, {
          ...arrived(record),
          sendingUrl: outcome.url ?? record.sendingUrl
        });
      }

      return;
    }

    // It did not say in time. The next time it may.
    if (outcome === null) {
      await wait(pollDelay(Date.now() - sentAt));
    }
  }
};

/** Follows every transfer on its way, each only once, until its end. */
export const trackBridgeTransfers = (): void => {
  for (const record of bridgeTransferStore.getState().transfers) {
    const { id, sentAt, state } = record;

    if (state !== "PENDING" || watched.has(id)) {
      continue;
    }

    watched.add(id);

    // A transfer just sent was seen leaving; one found again was not.
    if (Date.now() - sentAt < MAX_BLIND_MS) {
      lastSeen.set(id, sentAt);
    }

    void watchDeparture(record).catch(() => undefined);
    void watchArrival(record)
      .catch(() => undefined)
      .finally(() => {
        watched.delete(id);
        lastSeen.delete(id);
      });
  }
};
