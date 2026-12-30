import { Localstorage } from "@/data/storage";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";

const WEB_PUSH_PROMPT_SNOOZE_MS = 24 * 60 * 60 * 1000;

interface AccountPushState {
  enabled: boolean;
  fcmToken: string | null;
  lastLanguage: string | null;
  promptSnoozedUntil: number | null;
}

interface State {
  byAccount: Record<string, AccountPushState>;
  getAccountPushState: (address: string) => AccountPushState;
  isPromptSnoozed: (address: string) => boolean;
  setEnabled: (address: string, enabled: boolean) => void;
  setFcmToken: (
    address: string,
    fcmToken: string | null,
    language?: string | null
  ) => void;
  snoozePrompt: (address: string) => void;
}

const emptyAccountState = (): AccountPushState => ({
  enabled: false,
  fcmToken: null,
  lastLanguage: null,
  promptSnoozedUntil: null
});

const normalizeAddress = (address: string): string => address.toLowerCase();

const { store: webPushStore, useStore: useWebPushStore } =
  createPersistedTrackedStore<State>(
    (set, get) => ({
      byAccount: {},
      getAccountPushState: (address) => {
        const key = normalizeAddress(address);
        return get().byAccount[key] ?? emptyAccountState();
      },
      isPromptSnoozed: (address) => {
        const { promptSnoozedUntil } = get().getAccountPushState(address);
        return (
          typeof promptSnoozedUntil === "number" &&
          promptSnoozedUntil > Date.now()
        );
      },
      setEnabled: (address, enabled) => {
        const key = normalizeAddress(address);
        set((state) => {
          const previous = state.byAccount[key] ?? emptyAccountState();

          return {
            byAccount: {
              ...state.byAccount,
              [key]: {
                ...previous,
                enabled,
                promptSnoozedUntil: enabled
                  ? null
                  : Date.now() + WEB_PUSH_PROMPT_SNOOZE_MS
              }
            }
          };
        });
      },
      setFcmToken: (address, fcmToken, language = null) => {
        const key = normalizeAddress(address);
        set((state) => ({
          byAccount: {
            ...state.byAccount,
            [key]: {
              ...emptyAccountState(),
              ...state.byAccount[key],
              fcmToken,
              lastLanguage:
                language ?? state.byAccount[key]?.lastLanguage ?? null
            }
          }
        }));
      },
      snoozePrompt: (address) => {
        const key = normalizeAddress(address);
        set((state) => ({
          byAccount: {
            ...state.byAccount,
            [key]: {
              ...emptyAccountState(),
              ...state.byAccount[key],
              promptSnoozedUntil: Date.now() + WEB_PUSH_PROMPT_SNOOZE_MS
            }
          }
        }));
      }
    }),
    { name: Localstorage.WebPushStore }
  );

export { useWebPushStore, webPushStore };
