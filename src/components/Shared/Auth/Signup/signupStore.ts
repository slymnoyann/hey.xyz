import { createTrackedSelector } from "react-tracked";
import { create } from "zustand";

type SignupScreen = "choose" | "minting" | "success";

interface SignupState {
  chosenUsername: string;
  accountAddress: string;
  screen: SignupScreen;
  transactionHash: string;
  onboardingToken: string;
  setChosenUsername: (username: string) => void;
  setAccountAddress: (accountAddress: string) => void;
  setScreen: (screen: SignupScreen) => void;
  setTransactionHash: (hash: string) => void;
  setOnboardingToken: (token: string) => void;
}

const store = create<SignupState>((set) => ({
  accountAddress: "",
  chosenUsername: "",
  onboardingToken: "",
  screen: "choose",
  setAccountAddress: (accountAddress) => set({ accountAddress }),
  setChosenUsername: (username) => set({ chosenUsername: username }),
  setOnboardingToken: (token) => set({ onboardingToken: token }),
  setScreen: (screen) => set({ screen }),
  setTransactionHash: (hash) => set({ transactionHash: hash }),
  transactionHash: ""
}));

export const useSignupStore = createTrackedSelector(store);
