import type { AccountFragment, PostFragment } from "@/indexer/generated";
import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  tipAccount?: AccountFragment;
  tipPost?: PostFragment;
  showTipModal: boolean;
  setShowTipModal: (
    showTipModal: boolean,
    target?: { account?: AccountFragment; post?: PostFragment }
  ) => void;
}

const { useStore: useTipModalStore } = createTrackedStore<State>((set) => ({
  setShowTipModal: (showTipModal, target) =>
    set(() =>
      showTipModal
        ? {
            showTipModal: true,
            tipAccount: target?.account,
            tipPost: target?.post
          }
        : {
            showTipModal: false,
            tipAccount: undefined,
            tipPost: undefined
          }
    ),
  showTipModal: false,
  tipAccount: undefined,
  tipPost: undefined
}));

export { useTipModalStore };
