/** One end of a sent transfer: all a screen needs to draw it, and no lists. */
export interface BridgeLeg {
  /** Smallest units, as text. */
  amount: string;
  /** What the recipient held there before it was sent, where that is known. */
  before?: string;
  chainId: number;
  chainLogo: string | null;
  chainName: string;
  decimals: number;
  explorer: string | null;
  symbol: string;
  tokenAddress: string;
  tokenLogo: string | null;
  usd: number | null;
}

/** What to ask a provider with, to learn whether the money has arrived. */
export type BridgeTracking =
  | {
      bridge: string | null;
      fromChainId: number;
      provider: "lifi";
      toChainId: number;
    }
  | { originChainId: number; provider: "across" }
  | { provider: "gaszip" }
  | {
      /** Someone pays it out after the deposit, also within one network. */
      isFilledLater?: boolean;
      provider: "relay";
      requestId: string;
    };

/** Who receives it, as far as they are known by more than an address. */
export interface BridgePerson {
  avatar: string | null;
  /** "@ada". */
  name: string;
}

export interface BridgeTransfer {
  from: BridgeLeg;
  /** Coins for the network fee that come along: "0.00126", and in dollars. */
  gasTopUp: { symbol: string; units: number | null; usd: number } | null;
  hash: string;
  /** The least that can arrive; null where the route pays what it quoted. */
  minimum: string | null;
  /** The other networks, where one deposit was split between several. */
  others?: BridgeLeg[];
  /** The wallet that paid. */
  owner: string;
  person: BridgePerson | null;
  recipient: string;
  /** How long the provider said it takes. */
  seconds: number | null;
  sentAt: number;
  to: BridgeLeg;
  tracking: BridgeTracking;
  /** Who carries it. */
  via: string;
}

/** `STALE` has been on its way for so long that nobody is asked any more. */
export type BridgeTransferState =
  | "DONE"
  | "FAILED"
  | "PENDING"
  | "REFUNDED"
  | "STALE";

export interface BridgeRecord extends BridgeTransfer {
  /** The hash it was sent under, which a sped up transaction does not keep. */
  id: string;
  /** Put aside for another transfer: it goes on in a line of its own. */
  isAside: boolean;
  /** Its end has been on screen. */
  isSeen: boolean;
  receivingUrl: string | null;
  sendingUrl: string | null;
  state: BridgeTransferState;
  /** How long it took, where that was seen from start to end. */
  tookSeconds: number | null;
}

const HASH_PATTERN = /^0x[a-fA-F0-9]{64}$/;
const PROVIDERS: ReadonlySet<unknown> = new Set([
  "across",
  "gaszip",
  "lifi",
  "relay"
]);
const STATES: ReadonlySet<unknown> = new Set<BridgeTransferState>([
  "DONE",
  "FAILED",
  "PENDING",
  "REFUNDED",
  "STALE"
]);

const isLeg = (leg: Partial<BridgeLeg> | undefined): boolean =>
  typeof leg?.amount === "string" &&
  /^\d+$/.test(leg.amount) &&
  typeof leg.chainId === "number" &&
  typeof leg.chainName === "string" &&
  typeof leg.decimals === "number" &&
  typeof leg.symbol === "string" &&
  typeof leg.tokenAddress === "string";

const isRecord = (value: unknown): value is BridgeRecord => {
  const record = value as Partial<BridgeRecord> | null;

  return (
    record !== null &&
    typeof record === "object" &&
    HASH_PATTERN.test(record.hash ?? "") &&
    HASH_PATTERN.test(record.id ?? "") &&
    typeof record.sentAt === "number" &&
    Number.isFinite(new Date(record.sentAt).valueOf()) &&
    typeof record.owner === "string" &&
    typeof record.recipient === "string" &&
    typeof record.via === "string" &&
    STATES.has(record.state) &&
    PROVIDERS.has(record.tracking?.provider) &&
    isLeg(record.from) &&
    isLeg(record.to) &&
    (record.others === undefined ||
      (Array.isArray(record.others) && record.others.every(isLeg)))
  );
};

/** Every network it goes to; more than one only for a split gas deposit. */
export const arrivalsOf = ({
  others = [],
  to
}: Pick<BridgeTransfer, "others" | "to">): BridgeLeg[] => [to, ...others];

/**
 * Within one network the wallet's own transaction does all of it: when it is
 * through, the coins have changed hands, and nobody else has to say so.
 */
export const isSettledOnSend = ({
  from,
  others = [],
  to,
  tracking
}: Pick<BridgeTransfer, "from" | "others" | "to" | "tracking">): boolean =>
  from.chainId === to.chainId &&
  others.length === 0 &&
  !(tracking.provider === "relay" && tracking.isFilledLater);

/** What a browser had kept. One spoilt entry costs that one, not the rest. */
export const readBridgeRecords = (value: unknown): BridgeRecord[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

export const toBridgeRecord = (transfer: BridgeTransfer): BridgeRecord => ({
  ...transfer,
  id: transfer.hash,
  isAside: false,
  isSeen: false,
  receivingUrl: null,
  sendingUrl: null,
  state: "PENDING",
  tookSeconds: null
});

/** Enough to look back on, and little enough to keep in a browser. */
const RECORD_LIMIT = 50;

/** Newest first. One still on its way is never the one to go. */
export const addBridgeRecord = (
  records: BridgeRecord[],
  record: BridgeRecord
): BridgeRecord[] => {
  const all = [record, ...records.filter(({ id }) => id !== record.id)];
  let extra = all.length - RECORD_LIMIT;

  return extra <= 0
    ? all
    : all
        .toReversed()
        .filter(({ state }) => {
          if (extra > 0 && state !== "PENDING") {
            extra -= 1;
            return false;
          }

          return true;
        })
        .toReversed();
};
