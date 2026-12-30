import type { Src } from "@livepeer/react";

const splitPlaybackId = (playbackId: string): string => {
  if (!playbackId.includes("+")) {
    return playbackId;
  }

  return playbackId.split("+")[1] || playbackId;
};

/** Matches Livepeer's URL parser so metrics can attach to HLS / WebRTC / FLV. */
export const getLivepeerPlaybackIdFromUrl = (
  sourceUrl: string
): string | undefined => {
  try {
    const parts = new URL(sourceUrl).pathname.split("/").filter(Boolean);
    const hlsIndex = parts.indexOf("hls");

    if (hlsIndex >= 0) {
      const playbackId = parts[hlsIndex + 1];
      return playbackId ? splitPlaybackId(playbackId) : undefined;
    }

    const recordingsIndex = parts.indexOf("recordings");

    if (recordingsIndex >= 0) {
      const playbackId = parts[recordingsIndex + 1];
      return playbackId ? splitPlaybackId(playbackId) : undefined;
    }

    if (parts.includes("webrtc") || parts.includes("flv")) {
      const playbackId = parts[parts.length - 1];
      return playbackId ? splitPlaybackId(playbackId) : undefined;
    }
  } catch {
    return undefined;
  }

  return undefined;
};

export const getLivepeerPlaybackId = (
  src: Src[] | null | undefined
): string | undefined => {
  if (!src?.length) {
    return undefined;
  }

  for (const item of src) {
    const playbackId = getLivepeerPlaybackIdFromUrl(item.src);

    if (playbackId) {
      return playbackId;
    }
  }

  return undefined;
};
