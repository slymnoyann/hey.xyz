import { createTrackedStore } from "@/store/createTrackedStore";

interface State {
  addresses: ReadonlySet<string>;
  addAuthor: (address: string) => void;
  removeAuthor: (address: string) => void;
}

const { useStore: useNotInterestedAuthorSessionStore } =
  createTrackedStore<State>((set) => ({
    addAuthor: (address) =>
      set((state) => {
        const key = address.toLowerCase();

        if (state.addresses.has(key)) {
          return state;
        }

        const addresses = new Set(state.addresses);
        addresses.add(key);
        return { addresses };
      }),
    addresses: new Set<string>(),
    removeAuthor: (address) =>
      set((state) => {
        const key = address.toLowerCase();

        if (!state.addresses.has(key)) {
          return state;
        }

        const addresses = new Set(state.addresses);
        addresses.delete(key);
        return { addresses };
      })
  }));

export default useNotInterestedAuthorSessionStore;
