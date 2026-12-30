import { createTrackedStore } from "@/store/createTrackedStore";

interface GroupLinkState {
  viewTransitionGroupAddress: string | null;
}

const { store: groupLinkStore, useStore: useGroupLinkStore } =
  createTrackedStore<GroupLinkState>(() => ({
    viewTransitionGroupAddress: null
  }));

export { groupLinkStore, useGroupLinkStore };
