import type { Address, Hex } from "viem";
import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

export interface SignlessSessionRecord {
  lensSignerAddress: Address | null;
  privateKey: Hex;
  signerAddress: Address;
}

interface SignlessSessionState {
  sessions: Record<string, SignlessSessionRecord>;
  clearAccountSession: (accountAddress: string) => void;
  getSession: (accountAddress: string) => SignlessSessionRecord | null;
  getOrCreateSession: (
    accountAddress: string
  ) => Promise<SignlessSessionRecord>;
  setLensSignerAddress: (
    accountAddress: string,
    lensSignerAddress: Address
  ) => void;
}

const normalizeAccountKey = (accountAddress: string) =>
  accountAddress.toLowerCase();

let accountsModulePromise: Promise<typeof import("viem/accounts")> | null =
  null;

const loadViemAccounts = () => {
  accountsModulePromise ??= import("viem/accounts");
  return accountsModulePromise;
};

const { store, useStore: useSignlessSessionStore } =
  createPersistedTrackedStore<SignlessSessionState>(
    (set, get) => ({
      clearAccountSession: (accountAddress) => {
        const key = normalizeAccountKey(accountAddress);
        set(({ sessions }) => {
          const next = { ...sessions };
          delete next[key];
          return { sessions: next };
        });
      },
      getOrCreateSession: async (accountAddress) => {
        const key = normalizeAccountKey(accountAddress);
        const existing = get().sessions[key];

        if (existing) {
          return existing;
        }

        const { generatePrivateKey, privateKeyToAccount } =
          await loadViemAccounts();
        const privateKey = generatePrivateKey();
        const account = privateKeyToAccount(privateKey);
        const record: SignlessSessionRecord = {
          lensSignerAddress: null,
          privateKey,
          signerAddress: account.address
        };

        set(({ sessions }) => ({
          sessions: { ...sessions, [key]: record }
        }));

        return record;
      },
      getSession: (accountAddress) => {
        const key = normalizeAccountKey(accountAddress);
        return get().sessions[key] ?? null;
      },
      sessions: {},
      setLensSignerAddress: (accountAddress, lensSignerAddress) => {
        const key = normalizeAccountKey(accountAddress);
        const existing = get().sessions[key];

        if (!existing) {
          return;
        }

        set(({ sessions }) => ({
          sessions: {
            ...sessions,
            [key]: { ...existing, lensSignerAddress }
          }
        }));
      }
    }),
    { name: Localstorage.SignlessSessionStore }
  );

export const getSignlessSession = (accountAddress: string) =>
  store.getState().getSession(accountAddress);

export const getOrCreateSignlessSession = (accountAddress: string) =>
  store.getState().getOrCreateSession(accountAddress);

export const setSignlessLensSignerAddress = (
  accountAddress: string,
  lensSignerAddress: Address
) => store.getState().setLensSignerAddress(accountAddress, lensSignerAddress);

export const resolveSignlessPrivateKeyForRawFrom = (
  accountAddress: string,
  rawFrom: Address
): Hex | null => {
  const session = getSignlessSession(accountAddress);

  if (!session) {
    return null;
  }

  const normalizedFrom = rawFrom.toLowerCase();
  const matchesStoredSigner =
    session.signerAddress.toLowerCase() === normalizedFrom;
  const matchesLensSigner =
    session.lensSignerAddress?.toLowerCase() === normalizedFrom;

  if (!matchesStoredSigner && !matchesLensSigner) {
    return null;
  }

  return session.privateKey;
};

export { useSignlessSessionStore };
