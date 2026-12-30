import type { PremiumTierValue } from "@/data/premium";
import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

interface State {
  clearTier: () => void;
  /** Unix ms when the plan was chosen, so an old pick cannot surprise anyone. */
  pickedAt: number | null;
  setTier: (tier: PremiumTierValue) => void;
  tier: PremiumTierValue | null;
}

/** A plan chosen before signing up stays relevant for a day. */
const PENDING_TIER_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * The plan a visitor picked while signed out.
 *
 * Signing up reloads the document, so "Sign up and get Pro" has to leave the
 * chosen tier somewhere that outlives the page — otherwise the reader lands on
 * Premium with no memory of what they asked for and has to choose again.
 */
const { store: pendingPremiumTierStore, useStore: usePendingPremiumTierStore } =
  createPersistedTrackedStore<State>(
    (set) => ({
      clearTier: () => set(() => ({ pickedAt: null, tier: null })),
      pickedAt: null,
      setTier: (tier) => set(() => ({ pickedAt: Date.now(), tier })),
      tier: null
    }),
    { name: Localstorage.PendingPremiumTierStore }
  );

export const readPendingPremiumTier = (): PremiumTierValue | null => {
  const { clearTier, pickedAt, tier } = pendingPremiumTierStore.getState();

  if (tier === null) {
    return null;
  }

  if (pickedAt === null || Date.now() - pickedAt > PENDING_TIER_TTL_MS) {
    clearTier();
    return null;
  }

  return tier;
};

export { pendingPremiumTierStore, usePendingPremiumTierStore };
