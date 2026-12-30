import { Localstorage } from "@/data/storage";
import {
  addBridgeRecord,
  type BridgeRecord,
  type BridgeTransfer,
  readBridgeRecords,
  toBridgeRecord
} from "@/helpers/bridge/transferRecord";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

interface State {
  addTransfer: (transfer: BridgeTransfer) => void;
  clearTransfers: (ids: readonly string[]) => void;
  /** The bridge is on screen and says itself what has arrived. */
  isBridgeOpen: boolean;
  setBridgeOpen: (isBridgeOpen: boolean) => void;
  /** Newest first, whatever became of them. */
  transfers: BridgeRecord[];
  updateTransfer: (id: string, patch: Partial<BridgeRecord>) => void;
}

/**
 * Every transfer sent from this browser. It is written down as soon as the
 * wallet has let go of the money and followed from wherever the reader is, so
 * leaving the page or reloading it loses sight of nothing.
 */
const { store: bridgeTransferStore, useStore: useBridgeTransferStore } =
  createPersistedTrackedStore<State>(
    (set) => ({
      addTransfer: (transfer) =>
        set(({ transfers }) => ({
          transfers: addBridgeRecord(transfers, toBridgeRecord(transfer))
        })),
      clearTransfers: (ids) =>
        set(({ transfers }) => ({
          transfers: transfers.filter(({ id }) => !ids.includes(id))
        })),
      isBridgeOpen: false,
      setBridgeOpen: (isBridgeOpen) => set({ isBridgeOpen }),
      transfers: [],
      updateTransfer: (id, patch) =>
        set(({ transfers }) => ({
          transfers: transfers.map((record) =>
            record.id === id ? { ...record, ...patch } : record
          )
        }))
    }),
    {
      merge: (kept, initial) => ({
        ...initial,
        transfers: readBridgeRecords(
          (kept as Partial<State> | undefined)?.transfers
        )
      }),
      name: Localstorage.BridgeTransferStore,
      partialize: ({ transfers }) => ({ transfers }) as State
    }
  );

/** Another tab has written: what it knows must not be written over. */
if (typeof window !== "undefined") {
  window.addEventListener("storage", ({ key }) => {
    if (key === Localstorage.BridgeTransferStore) {
      void (
        bridgeTransferStore as unknown as {
          persist: { rehydrate: () => Promise<void> | void };
        }
      ).persist.rehydrate();
    }
  });
}

export { bridgeTransferStore, useBridgeTransferStore };
