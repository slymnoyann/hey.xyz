import { TRANSFORMS } from "@/data/constants";

/** `poster` has no srcset: pick the size the poster image already loaded. */
export const resolveVideoPosterTransform = (): string =>
  typeof window !== "undefined" &&
  window.innerWidth * window.devicePixelRatio <= 780
    ? TRANSFORMS.ATTACHMENT_FEED_MOBILE
    : TRANSFORMS.ATTACHMENT_FEED;
