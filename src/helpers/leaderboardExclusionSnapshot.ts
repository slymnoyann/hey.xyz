export interface LeaderboardExcludedAccount {
  address: string;
  /** @default true — /connect and search "you might like" suggestions */
  excludeConnect?: boolean;
  /** @default true — all-time Hey Point leaderboard */
  excludeHp?: boolean;
  /** @default true — creator-award month boards */
  excludeRewards?: boolean;
  localName: string;
}

/**
 * Accounts are matched on the last 12 characters of the address: the shared
 * list carries only those. 48 bits do not collide in a list of this size.
 */
const EXCLUSION_KEY_LENGTH = 12;

const toExclusionKey = (address: string): string =>
  address.toLowerCase().slice(-EXCLUSION_KEY_LENGTH);

type ExclusionScope = "excludeConnect" | "excludeHp" | "excludeRewards";

interface LeaderboardExclusionSets {
  any: Set<string>;
  connect: Set<string>;
  fully: Set<string>;
  hp: Set<string>;
  rewards: Set<string>;
}

const EMPTY_SETS: LeaderboardExclusionSets = {
  any: new Set(),
  connect: new Set(),
  fully: new Set(),
  hp: new Set(),
  rewards: new Set()
};

const resolvesExclusionScope = (
  account: LeaderboardExcludedAccount,
  scope: ExclusionScope
): boolean => account[scope] ?? true;

const buildLeaderboardExclusionSets = (
  accounts: readonly LeaderboardExcludedAccount[]
): LeaderboardExclusionSets => {
  const rewards = new Set<string>();
  const hp = new Set<string>();
  const connect = new Set<string>();
  const fully = new Set<string>();
  const any = new Set<string>();

  for (const account of accounts) {
    const address = toExclusionKey(account.address);
    const excludeRewards = resolvesExclusionScope(account, "excludeRewards");
    const excludeHp = resolvesExclusionScope(account, "excludeHp");
    const excludeConnect = resolvesExclusionScope(account, "excludeConnect");

    if (excludeRewards) {
      rewards.add(address);
    }

    if (excludeHp) {
      hp.add(address);
    }

    if (excludeConnect) {
      connect.add(address);
    }

    if (excludeRewards && excludeHp && excludeConnect) {
      fully.add(address);
    }

    if (excludeRewards || excludeHp || excludeConnect) {
      any.add(address);
    }
  }

  return { any, connect, fully, hp, rewards };
};

export const LEADERBOARD_EXCLUSION_SESSION_STORAGE_KEY =
  "hey:leaderboard-excluded-accounts:v2";

const fingerprintExcludedAccounts = (
  accounts: readonly LeaderboardExcludedAccount[]
): string =>
  accounts
    .map((account) => {
      const excludeConnect = resolvesExclusionScope(account, "excludeConnect");
      const excludeHp = resolvesExclusionScope(account, "excludeHp");
      const excludeRewards = resolvesExclusionScope(account, "excludeRewards");

      return `${account.address.toLowerCase()}:${Number(excludeConnect)}${Number(excludeHp)}${Number(excludeRewards)}`;
    })
    .sort()
    .join("|");

let currentSets: LeaderboardExclusionSets = EMPTY_SETS;
let currentAccounts: readonly LeaderboardExcludedAccount[] = [];
let hasAppliedSnapshot = false;
let hasCompletedLoadAttempt = false;
let currentFingerprint = "";
let revision = 0;
const listeners = new Set<() => void>();

const notifyRevision = (): void => {
  revision += 1;

  for (const listener of listeners) {
    listener();
  }
};

const isBrowserSessionStorageAvailable = (): boolean => {
  try {
    return typeof sessionStorage !== "undefined";
  } catch {
    return false;
  }
};

export const parseLeaderboardExcludedAccountsCache = (
  raw: string
): LeaderboardExcludedAccount[] | null => {
  try {
    const parsed = JSON.parse(raw) as unknown;

    if (!Array.isArray(parsed)) {
      return null;
    }

    const accounts: LeaderboardExcludedAccount[] = [];

    for (const row of parsed) {
      if (!row || typeof row !== "object") {
        continue;
      }

      const address =
        typeof (row as { address?: unknown }).address === "string"
          ? (row as { address: string }).address
          : "";
      const localName =
        typeof (row as { localName?: unknown }).localName === "string"
          ? (row as { localName: string }).localName
          : "";

      if (!address) {
        continue;
      }

      accounts.push({
        address,
        excludeConnect:
          typeof (row as { excludeConnect?: unknown }).excludeConnect ===
          "boolean"
            ? (row as { excludeConnect: boolean }).excludeConnect
            : undefined,
        excludeHp:
          typeof (row as { excludeHp?: unknown }).excludeHp === "boolean"
            ? (row as { excludeHp: boolean }).excludeHp
            : undefined,
        excludeRewards:
          typeof (row as { excludeRewards?: unknown }).excludeRewards ===
          "boolean"
            ? (row as { excludeRewards: boolean }).excludeRewards
            : undefined,
        localName
      });
    }

    return accounts;
  } catch {
    return null;
  }
};

export const applyLeaderboardExcludedAccounts = (
  accounts: readonly LeaderboardExcludedAccount[]
): void => {
  const nextFingerprint = fingerprintExcludedAccounts(accounts);

  if (hasAppliedSnapshot && nextFingerprint === currentFingerprint) {
    hasCompletedLoadAttempt = true;
    return;
  }

  currentAccounts = accounts;
  currentSets = buildLeaderboardExclusionSets(accounts);
  currentFingerprint = nextFingerprint;
  hasAppliedSnapshot = true;
  hasCompletedLoadAttempt = true;
  notifyRevision();
};

export const markLeaderboardExclusionLoadFailed = (): void => {
  if (hasCompletedLoadAttempt) {
    return;
  }

  hasCompletedLoadAttempt = true;
  notifyRevision();
};

export const resetLeaderboardExcludedAccounts = (): void => {
  currentAccounts = [];
  currentSets = EMPTY_SETS;
  currentFingerprint = "";
  hasAppliedSnapshot = false;
  hasCompletedLoadAttempt = false;
  notifyRevision();
};

export const restoreLeaderboardExcludedAccountsFromSession = (): boolean => {
  if (!isBrowserSessionStorageAvailable()) {
    return false;
  }

  const raw = sessionStorage.getItem(LEADERBOARD_EXCLUSION_SESSION_STORAGE_KEY);

  if (!raw) {
    return false;
  }

  const accounts = parseLeaderboardExcludedAccountsCache(raw);

  if (!accounts) {
    return false;
  }

  applyLeaderboardExcludedAccounts(accounts);
  return true;
};

export const persistLeaderboardExcludedAccountsToSession = (
  accounts: readonly LeaderboardExcludedAccount[]
): void => {
  if (!isBrowserSessionStorageAvailable()) {
    return;
  }

  try {
    sessionStorage.setItem(
      LEADERBOARD_EXCLUSION_SESSION_STORAGE_KEY,
      JSON.stringify(accounts)
    );
  } catch {
    //
  }
};

export const isLeaderboardExclusionResolved = (): boolean =>
  hasAppliedSnapshot || hasCompletedLoadAttempt;

export const getLeaderboardExclusionRevision = (): number => revision;

export const subscribeLeaderboardExclusionRevision = (
  listener: () => void
): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const getLeaderboardExcludedAccounts =
  (): readonly LeaderboardExcludedAccount[] => currentAccounts;

export const getLeaderboardExcludedAddresses = (): readonly string[] =>
  currentAccounts.map((account) => account.address);

export const isCreatorRewardsExcludedAddress = (address: string): boolean =>
  currentSets.rewards.has(toExclusionKey(address));

export const isHpLeaderboardExcludedAddress = (address: string): boolean =>
  currentSets.hp.has(toExclusionKey(address));

export const isConnectExcludedAddress = (address: string): boolean =>
  currentSets.connect.has(toExclusionKey(address));

export const isFullyExcludedAddress = (address: string): boolean =>
  currentSets.fully.has(toExclusionKey(address));

export const isLeaderboardExcludedAddress = (address: string): boolean =>
  currentSets.any.has(toExclusionKey(address));

/** @deprecated Use `isCreatorRewardsExcludedAddress`. */
export const isLeaderboardJuneExcludedAddress = isCreatorRewardsExcludedAddress;

restoreLeaderboardExcludedAccountsFromSession();
