import type { SharePayload, ShareTarget } from "@/helpers/getShareChannels";

type NativeShareOutcome = "aborted" | "failed" | "shared" | "unsupported";

const isMobileShareDevice = (): boolean => {
  if (typeof navigator === "undefined") {
    return false;
  }

  return (
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 &&
      window.matchMedia("(max-width: 768px)").matches)
  );
};

export const canUseNativeShare = (payload: SharePayload): boolean => {
  if (!isMobileShareDevice() || !navigator.share) {
    return false;
  }

  const shareData: ShareData = {
    text: payload.text,
    title: payload.title,
    url: payload.url
  };

  try {
    return navigator.canShare?.(shareData) ?? true;
  } catch {
    return false;
  }
};

export const shareViaNative = async (
  payload: SharePayload,
  target: ShareTarget = "post"
): Promise<NativeShareOutcome> => {
  if (!canUseNativeShare(payload)) {
    return "unsupported";
  }

  try {
    await navigator.share({
      text: payload.text,
      title: payload.title,
      url: payload.url
    });
    umami.track(`share_${target}_native`);
    return "shared";
  } catch (error) {
    if ((error as Error).name === "AbortError") {
      return "aborted";
    }

    return "failed";
  }
};
