import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  followStateByAddress: Record<string, boolean>;
  clearOptimisticFollow: (address: string) => void;
  setOptimisticFollow: (address: string, isFollowing: boolean) => void;
}

const normalizeAddress = (address: string): string => address.toLowerCase();

const { store: optimisticFollowStore, useStore: useOptimisticFollowStore } =
  createTrackedStore<State>((set) => ({
    clearOptimisticFollow: (address) =>
      set((state) => {
        const key = normalizeAddress(address);

        if (!(key in state.followStateByAddress)) {
          return state;
        }

        const { [key]: _removed, ...followStateByAddress } =
          state.followStateByAddress;
        return { followStateByAddress };
      }),
    followStateByAddress: {},
    setOptimisticFollow: (address, isFollowing) =>
      set((state) => ({
        followStateByAddress: {
          ...state.followStateByAddress,
          [normalizeAddress(address)]: isFollowing
        }
      }))
  }));

export { optimisticFollowStore, useOptimisticFollowStore };
