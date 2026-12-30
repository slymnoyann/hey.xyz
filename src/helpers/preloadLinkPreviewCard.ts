import { keepFirstScreenModule } from "@/helpers/firstScreenModules";

let isReady = false;
let pending: Promise<void> | null = null;

/** True when a link card draws itself at once, without a stand-in first. */
export const isLinkPreviewCardReady = (): boolean => isReady;

/**
 * The card's code, kept for `React.lazy`. Asked for only when the first card
 * rendered, its skeleton stayed for 300 ms more although the preview was there:
 * React holds back what replaces a stand-in it has just shown.
 */
export const preloadLinkPreviewCard = (): Promise<void> => {
  pending ??= keepFirstScreenModule(
    "LinkPreviewCard",
    import("@/components/Shared/Post/LinkPreviewCard")
  )
    .then(() => {
      isReady = true;
    })
    .catch(() => {
      // The row asks again itself.
      pending = null;
    });

  return pending;
};
