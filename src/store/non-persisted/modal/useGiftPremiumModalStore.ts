import type { PremiumTierValue } from "@/data/premium";
import type { AccountFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  giftingAccount?: AccountFragment;
  initialGiftTier?: PremiumTierValue;
  showGiftPremiumModal: boolean;
  setShowGiftPremiumModal: (
    showGiftPremiumModal: boolean,
    giftingAccount?: AccountFragment,
    initialGiftTier?: PremiumTierValue
  ) => void;
}

const { useStore: useGiftPremiumModalStore } = createTrackedStore<State>(
  (set) => ({
    giftingAccount: undefined,
    initialGiftTier: undefined,
    setShowGiftPremiumModal: (
      showGiftPremiumModal,
      giftingAccount,
      initialGiftTier
    ) =>
      set(() =>
        showGiftPremiumModal
          ? { giftingAccount, initialGiftTier, showGiftPremiumModal: true }
          : {
              giftingAccount: undefined,
              initialGiftTier: undefined,
              showGiftPremiumModal: false
            }
      ),
    showGiftPremiumModal: false
  })
);

export { useGiftPremiumModalStore };
