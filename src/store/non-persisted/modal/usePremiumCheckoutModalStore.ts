import { PremiumTier, type PremiumTierValue } from "@/data/premium";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  showPremiumCheckoutModal: boolean;
  targetTier: Exclude<PremiumTierValue, typeof PremiumTier.NONE>;
  setShowPremiumCheckoutModal: (
    showPremiumCheckoutModal: boolean,
    targetTier?: Exclude<PremiumTierValue, typeof PremiumTier.NONE>
  ) => void;
}

const {
  store: premiumCheckoutModalStore,
  useStore: usePremiumCheckoutModalStore
} = createTrackedStore<State>((set) => ({
  setShowPremiumCheckoutModal: (showPremiumCheckoutModal, targetTier) =>
    set(() =>
      showPremiumCheckoutModal
        ? {
            showPremiumCheckoutModal: true,
            targetTier: targetTier ?? PremiumTier.ENTERPRISE
          }
        : {
            showPremiumCheckoutModal: false,
            targetTier: PremiumTier.ENTERPRISE
          }
    ),
  showPremiumCheckoutModal: false,
  targetTier: PremiumTier.ENTERPRISE
}));

export { premiumCheckoutModalStore, usePremiumCheckoutModalStore };
