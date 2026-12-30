import { createTrackedStore } from "@/store/createTrackedStore";

export type PublishSuccessKind = "comment" | "post" | "quote" | "repost";

const PUBLISH_SUCCESS_BANNER_MS = 5000;

interface PublishSuccessBannerPayload {
  kind: PublishSuccessKind;
  slug?: string | null;
}

interface PublishSuccessBanner {
  kind: PublishSuccessKind;
  nonce: number;
  slug: string | null;
}

interface PublishSuccessBannerState {
  banner: PublishSuccessBanner | null;
  dismiss: () => void;
  show: (payload: PublishSuccessBannerPayload) => void;
}

let dismissTimer: number | undefined;
let nonce = 0;

const clearDismissTimer = (): void => {
  if (dismissTimer === undefined) {
    return;
  }

  window.clearTimeout(dismissTimer);
  dismissTimer = undefined;
};

const {
  store: publishSuccessBannerStore,
  useStore: usePublishSuccessBannerStore
} = createTrackedStore<PublishSuccessBannerState>((set, get) => ({
  banner: null,
  dismiss: () => {
    clearDismissTimer();
    set({ banner: null });
  },
  show: ({ kind, slug }) => {
    clearDismissTimer();
    nonce += 1;
    const normalizedSlug = slug ? String(slug) : null;

    set({
      banner: {
        kind,
        nonce,
        slug:
          normalizedSlug && normalizedSlug.length > 0 ? normalizedSlug : null
      }
    });

    dismissTimer = window.setTimeout(() => {
      get().dismiss();
    }, PUBLISH_SUCCESS_BANNER_MS);
  }
}));

export const showPublishSuccessBanner = (
  payload: PublishSuccessBannerPayload
): void => {
  publishSuccessBannerStore.getState().show(payload);
};

export { usePublishSuccessBannerStore };
