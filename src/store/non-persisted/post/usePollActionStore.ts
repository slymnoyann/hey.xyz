import { create } from "zustand";
import { DEFAULT_POLL_DURATION_PRESET } from "@/helpers/pollConstraints";
import type { PollActionType } from "@/types/hey";

const INITIAL_POLL_ACTION: PollActionType = {
  allowMultipleAnswers: false,
  durationPresetId: DEFAULT_POLL_DURATION_PRESET,
  enabled: false,
  options: ["", ""]
};

interface State {
  pollAction: PollActionType;
  reset: () => void;
  setPollAction: (pollAction: PollActionType) => void;
}

const store = create<State>((set) => ({
  pollAction: INITIAL_POLL_ACTION,
  reset: () => set(() => ({ pollAction: INITIAL_POLL_ACTION })),
  setPollAction: (pollAction) => set(() => ({ pollAction }))
}));

export const usePollActionStore = store;
