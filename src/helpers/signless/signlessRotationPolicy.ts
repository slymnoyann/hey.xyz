/**
 * Warn to remove account managers with stale access.
 *
 * The Lens API does not expose a manager's last-used timestamp, so inactivity
 * is derived from the freshest evidence we have: the newest outgoing on-chain
 * transaction, the last time the manager signed for this app, or the manager's
 * `addedAt` when nothing better is known. A manager that never transacted
 * (`neverUsed`) always falls back to `addedAt`.
 */
const MANAGER_INACTIVITY_ROTATION_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

interface AccountManagerActivity {
  firstSeenAt: number;
  lastUsedAt?: number;
  neverUsed?: boolean;
}

export const isAccountManagerInactiveForRotation = (
  activity: AccountManagerActivity | undefined | null,
  now = Date.now()
): boolean => {
  if (!activity) {
    return false;
  }

  const referenceAt = activity.neverUsed
    ? activity.firstSeenAt
    : (activity.lastUsedAt ?? activity.firstSeenAt);

  if (!Number.isFinite(referenceAt) || referenceAt <= 0) {
    return false;
  }

  return now - referenceAt >= MANAGER_INACTIVITY_ROTATION_INTERVAL_MS;
};
