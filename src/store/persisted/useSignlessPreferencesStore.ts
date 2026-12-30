import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

interface SignlessPreferencesState {
  enabledAccounts: Record<string, boolean>;
  isSignlessEnabledForAccount: (accountAddress: string) => boolean;
  setSignlessEnabled: (accountAddress: string, enabled: boolean) => void;
}

const normalizeAccountKey = (accountAddress: string) =>
  accountAddress.toLowerCase();

const { store, useStore: useSignlessPreferencesStore } =
  createPersistedTrackedStore<SignlessPreferencesState>(
    (set, get) => ({
      enabledAccounts: {},
      isSignlessEnabledForAccount: (accountAddress) => {
        const key = normalizeAccountKey(accountAddress);
        return Boolean(get().enabledAccounts[key]);
      },
      setSignlessEnabled: (accountAddress, enabled) => {
        const key = normalizeAccountKey(accountAddress);
        set(({ enabledAccounts }) => ({
          enabledAccounts: {
            ...enabledAccounts,
            [key]: enabled
          }
        }));
      }
    }),
    { name: Localstorage.SignlessPreferencesStore }
  );

export const setSignlessEnabledForAccount = (
  accountAddress: string,
  enabled: boolean
) => store.getState().setSignlessEnabled(accountAddress, enabled);

export { useSignlessPreferencesStore };
