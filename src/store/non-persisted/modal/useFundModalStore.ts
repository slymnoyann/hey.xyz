import type { Address } from "viem";
import { preloadWeb3Provider } from "@/components/Common/Providers/DeferredWeb3Provider";
import { createTrackedStore } from "@/store/createTrackedStore";

export interface FundingToken {
  contractAddress: Address;
  symbol: string;
}

interface TopUpAmount {
  showFundModal: boolean;
  token?: FundingToken;
  amountToTopUp?: number;
  requiredLensBalance?: number;
}

interface State {
  showFundModal: boolean;
  token?: FundingToken;
  amountToTopUp?: number;
  requiredLensBalance?: number;
  pendingDepositSuccess?: () => void | Promise<void>;
  setShowFundModal: ({
    showFundModal,
    token,
    amountToTopUp,
    requiredLensBalance
  }: TopUpAmount) => void;
  setPendingDepositSuccess: (handler?: () => void | Promise<void>) => void;
  clearPendingDepositSuccess: () => void;
}

const { store: fundModalStore, useStore: useFundModalStore } =
  createTrackedStore<State>((set) => ({
    amountToTopUp: undefined,
    clearPendingDepositSuccess: () => set({ pendingDepositSuccess: undefined }),
    pendingDepositSuccess: undefined,
    requiredLensBalance: undefined,
    setPendingDepositSuccess: (handler) =>
      set({ pendingDepositSuccess: handler }),
    setShowFundModal: ({
      showFundModal,
      token,
      amountToTopUp,
      requiredLensBalance
    }) => {
      if (showFundModal) {
        void preloadWeb3Provider();
      }

      // Closing keeps the token: the dialog still shows it on its way out.
      set(
        showFundModal
          ? { amountToTopUp, requiredLensBalance, showFundModal, token }
          : { showFundModal }
      );
    },
    showFundModal: false,
    token: undefined
  }));

export { fundModalStore, useFundModalStore };
