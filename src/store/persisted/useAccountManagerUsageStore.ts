import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

interface ManagerUsageRecord {
  firstSeenAt: number;
  lastCheckedAt?: number;
  lastUsedAt?: number;
  neverUsed?: boolean;
}

interface ManagerSeenInput {
  addedAt?: string;
  manager: string;
}

interface ManagerActivityUpdate {
  hasEverTransacted: boolean | null;
  lastActivityAtMs: number | null;
}

interface AccountManagerUsageState {
  applyManagerActivity: (
    managerAddress: string,
    update: ManagerActivityUpdate,
    at?: number
  ) => void;
  markManagerUsed: (managerAddress: string, at?: number) => void;
  markManagersSeen: (managers: ManagerSeenInput[], at?: number) => void;
  usage: Record<string, ManagerUsageRecord>;
}

const normalizeManagerKey = (managerAddress: string) =>
  managerAddress.toLowerCase();

const parseDateTimeToMs = (value: string | undefined): number | null => {
  if (!value) {
    return null;
  }

  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const { store, useStore: useAccountManagerUsageStore } =
  createPersistedTrackedStore<AccountManagerUsageState>(
    (set, get) => ({
      applyManagerActivity: (managerAddress, update, at = Date.now()) => {
        const key = normalizeManagerKey(managerAddress);
        const learnedSomething =
          update.hasEverTransacted !== null || update.lastActivityAtMs !== null;

        set(({ usage }) => {
          const existing = usage[key] ?? { firstSeenAt: at };
          const lastUsedAt =
            update.lastActivityAtMs === null
              ? existing.lastUsedAt
              : Math.max(existing.lastUsedAt ?? 0, update.lastActivityAtMs);

          return {
            usage: {
              ...usage,
              [key]: {
                ...existing,
                lastCheckedAt: learnedSomething ? at : existing.lastCheckedAt,
                lastUsedAt,
                neverUsed:
                  update.hasEverTransacted === false ? true : existing.neverUsed
              }
            }
          };
        });
      },
      markManagersSeen: (managers, at = Date.now()) => {
        const { usage } = get();
        const updates: Record<string, ManagerUsageRecord> = {};

        for (const manager of managers) {
          const key = normalizeManagerKey(manager.manager);
          const existing = usage[key];
          const addedAtMs = parseDateTimeToMs(manager.addedAt);

          if (!existing) {
            updates[key] = { firstSeenAt: addedAtMs ?? at };
            continue;
          }

          // Upgrade records that were seeded with "now" before the manager's
          // on-chain addedAt was taken into account, unless usage was observed.
          if (
            existing.lastUsedAt === undefined &&
            addedAtMs !== null &&
            addedAtMs < existing.firstSeenAt
          ) {
            updates[key] = { ...existing, firstSeenAt: addedAtMs };
          }
        }

        if (Object.keys(updates).length === 0) {
          return;
        }

        set(({ usage: currentUsage }) => ({
          usage: { ...currentUsage, ...updates }
        }));
      },
      markManagerUsed: (managerAddress, at = Date.now()) => {
        const key = normalizeManagerKey(managerAddress);
        const existing = get().usage[key];

        if (existing?.lastUsedAt !== undefined && existing.lastUsedAt >= at) {
          return;
        }

        set(({ usage }) => ({
          usage: {
            ...usage,
            [key]: {
              firstSeenAt: existing?.firstSeenAt ?? at,
              lastUsedAt: at
            }
          }
        }));
      },
      usage: {}
    }),
    { name: Localstorage.AccountManagerUsageStore }
  );

export const markAccountManagerUsed = (managerAddress: string, at?: number) =>
  store.getState().markManagerUsed(managerAddress, at);

export const markAccountManagersSeen = (
  managers: ManagerSeenInput[],
  at?: number
) => store.getState().markManagersSeen(managers, at);

export const applyAccountManagerActivity = (
  managerAddress: string,
  update: ManagerActivityUpdate,
  at?: number
) => store.getState().applyManagerActivity(managerAddress, update, at);

export const getAccountManagerUsage = (managerAddress: string) =>
  store.getState().usage[normalizeManagerKey(managerAddress)];

export { useAccountManagerUsageStore };
