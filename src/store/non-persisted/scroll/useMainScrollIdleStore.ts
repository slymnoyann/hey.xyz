import { useCallback, useSyncExternalStore } from "react";
import { createTrackedStore } from "@/store/createTrackedStore";

export const MAIN_SCROLL_IDLE_DELAY_MS = 450;

interface MainScrollIdleState {
  isMainScrollIdle: boolean;
  setMainScrollIdle: (idle: boolean) => void;
}

const { store: mainScrollIdleStore, useStore: useMainScrollIdleStore } =
  createTrackedStore<MainScrollIdleState>((set) => ({
    isMainScrollIdle: true,
    setMainScrollIdle: (idle) => set({ isMainScrollIdle: idle })
  }));

export const setMainScrollIdle = (idle: boolean): void => {
  mainScrollIdleStore.getState().setMainScrollIdle(idle);
};

export const isMainScrollIdle = (): boolean =>
  mainScrollIdleStore.getState().isMainScrollIdle;

/**
 * Subscribes to the idle flag only while `enabled` is true. Feed posts mount
 * this per row; unconditional subscriptions make every scroll start/stop
 * re-render the whole feed inside the idle timer, which shows up as long
 * `setTimeout` handler tasks and scroll jank. Disabled consumers read `true`
 * and never re-render on idle flips.
 */
export const useMainScrollIdleWhen = (enabled: boolean): boolean => {
  const subscribe = useCallback(
    (onStoreChange: () => void) =>
      enabled ? mainScrollIdleStore.subscribe(onStoreChange) : () => {},
    [enabled]
  );

  return useSyncExternalStore(
    subscribe,
    () => (enabled ? isMainScrollIdle() : true),
    () => true
  );
};

export { mainScrollIdleStore, useMainScrollIdleStore };
