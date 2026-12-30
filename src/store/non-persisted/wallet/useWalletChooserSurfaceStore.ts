import { create } from "zustand";

interface WalletChooserSurfaceStore {
  surfaceCount: number;
  attachWalletChooserSurface: () => () => void;
}

const useWalletChooserSurfaceStore = create<WalletChooserSurfaceStore>(
  (set) => ({
    attachWalletChooserSurface: () => {
      set((state) => ({ surfaceCount: state.surfaceCount + 1 }));

      return () =>
        set((state) => ({
          surfaceCount: Math.max(0, state.surfaceCount - 1)
        }));
    },
    surfaceCount: 0
  })
);

export default useWalletChooserSurfaceStore;
