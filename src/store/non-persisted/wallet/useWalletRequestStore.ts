import { create } from "zustand";

export interface PendingWalletRequest {
  cancel: () => void;
  id: number;
  /** Opens the wallet app; null until the request has reached the relay. */
  openUrl: string | null;
  walletName: string | null;
}

interface WalletRequestStore {
  /** Last request that waits for an answer from a wallet app on this phone. */
  request: PendingWalletRequest | null;
}

/** Plain store: written by helpers/mobileWalletConnect, read by the sheet. */
const useWalletRequestStore = create<WalletRequestStore>(() => ({
  request: null
}));

/**
 * For a sheet that closes mid-signature. The request is told no as well as
 * forgotten: left waiting, it would come back as a sheet of its own.
 */
export const dropWalletRequest = (): void => {
  useWalletRequestStore.getState().request?.cancel();
  useWalletRequestStore.setState({ request: null });
};

export default useWalletRequestStore;
