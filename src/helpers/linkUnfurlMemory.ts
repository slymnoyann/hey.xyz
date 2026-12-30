import { readSeededLinkPreview } from "@/helpers/linkPreviewSeed";
import type { LinkUnfurlPayload } from "@/helpers/linkUnfurl";
import { isChallengeTitle } from "@/helpers/linkUnfurlChallenge";

/**
 * Link previews are fetched after the post paints, so a feed row first shows
 * the compact skeleton and then grows by a full cover image (~300px) when the
 * unfurl lands — the largest layout shift on Home. Two small memories remove
 * most of it:
 *
 * - the last payload per URL, so a post seen before paints its preview on the
 *   first frame (react-query still revalidates it on its own schedule);
 * - the last shape per host, so a new link from a site that serves covers
 *   reserves the cover-sized skeleton instead of the compact one.
 */
const PAYLOADS_STORAGE_KEY = "hey:link-unfurl:v1";
const SHAPES_STORAGE_KEY = "hey:link-preview-shapes:v1";
const MAX_REMEMBERED_PAYLOADS = 150;
const MAX_REMEMBERED_SHAPES = 300;
/** A stored preview stands in on first paint for at most this long. */
const REMEMBERED_PAYLOAD_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const REMEMBERED_DESCRIPTION_MAX_CHARS = 400;
const WRITE_DELAY_MS = 500;

export type LinkPreviewShape = "compact" | "rich";

export interface RememberedLinkUnfurl {
  at: number;
  payload: LinkUnfurlPayload;
}

let payloads: Map<string, RememberedLinkUnfurl> | null = null;
let shapes: Map<string, LinkPreviewShape> | null = null;
let writeTimer: ReturnType<typeof setTimeout> | null = null;

const isOptionalString = (value: unknown): boolean =>
  value === undefined || value === null || typeof value === "string";

const isRememberedLinkUnfurl = (
  value: unknown
): value is RememberedLinkUnfurl => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const { at, payload } = value as Partial<RememberedLinkUnfurl>;

  return (
    typeof at === "number" &&
    Boolean(payload) &&
    typeof payload === "object" &&
    isOptionalString(payload?.title) &&
    isOptionalString(payload?.description) &&
    isOptionalString(payload?.thumbnail_url) &&
    isOptionalString(payload?.provider_name) &&
    // A bot-wall title remembered before the filter knew it ("Human
    // Verification") is dropped here, so neither the card nor the feed
    // prefetch paints it again.
    !isChallengeTitle(payload?.title)
  );
};

const isLinkPreviewShape = (value: unknown): value is LinkPreviewShape =>
  value === "compact" || value === "rich";

const readStoredMap = <T>(
  key: string,
  isValue: (value: unknown) => value is T
): Map<string, T> => {
  const map = new Map<string, T>();

  try {
    const raw = localStorage.getItem(key);

    if (!raw) {
      return map;
    }

    const entries = JSON.parse(raw) as unknown;

    if (!Array.isArray(entries)) {
      return map;
    }

    for (const entry of entries) {
      if (
        Array.isArray(entry) &&
        typeof entry[0] === "string" &&
        isValue(entry[1])
      ) {
        map.set(entry[0], entry[1]);
      }
    }
  } catch {
    // Unreadable storage: start empty.
  }

  return map;
};

const getPayloads = (): Map<string, RememberedLinkUnfurl> => {
  payloads ??= readStoredMap(PAYLOADS_STORAGE_KEY, isRememberedLinkUnfurl);
  return payloads;
};

const getShapes = (): Map<string, LinkPreviewShape> => {
  shapes ??= readStoredMap(SHAPES_STORAGE_KEY, isLinkPreviewShape);
  return shapes;
};

const scheduleWrite = (): void => {
  if (writeTimer !== null) {
    return;
  }

  writeTimer = setTimeout(() => {
    writeTimer = null;

    try {
      localStorage.setItem(
        PAYLOADS_STORAGE_KEY,
        JSON.stringify([...getPayloads()])
      );
      localStorage.setItem(
        SHAPES_STORAGE_KEY,
        JSON.stringify([...getShapes()])
      );
    } catch {
      // Storage full or unavailable: the memory still serves this page.
    }
  }, WRITE_DELAY_MS);
};

/** Most recent last, oldest evicted first. */
const touch = <T>(
  map: Map<string, T>,
  key: string,
  value: T,
  max: number
): void => {
  map.delete(key);
  map.set(key, value);

  while (map.size > max) {
    const oldest = map.keys().next().value;

    if (oldest === undefined) {
      break;
    }

    map.delete(oldest);
  }
};

const hostKey = (url: string): string | null => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};

export const readRememberedLinkUnfurl = (
  url: string
): RememberedLinkUnfurl | null => {
  // The card in the document is newer than anything this browser kept, and
  // lets the row paint at its full height on the first frame.
  const seeded = readSeededLinkPreview(url);

  if (seeded && !isChallengeTitle(seeded.title)) {
    return { at: Date.now(), payload: seeded };
  }

  const entry = getPayloads().get(url);

  if (!entry || Date.now() - entry.at > REMEMBERED_PAYLOAD_MAX_AGE_MS) {
    return null;
  }

  return entry;
};

export const readRememberedLinkPreviewShape = (
  url: string
): LinkPreviewShape | null => {
  const host = hostKey(url);

  return host ? (getShapes().get(host) ?? null) : null;
};

/** Called with every unfurl answer; `null` is "no usable metadata". */
export const rememberLinkUnfurl = (
  url: string,
  payload: LinkUnfurlPayload | null
): void => {
  const host = hostKey(url);
  const title = payload?.title?.trim() || null;
  const thumbnailUrl = payload?.thumbnail_url?.trim() || null;

  if (host) {
    touch(
      getShapes(),
      host,
      title && thumbnailUrl ? "rich" : "compact",
      MAX_REMEMBERED_SHAPES
    );
  }

  if (payload) {
    touch(
      getPayloads(),
      url,
      {
        at: Date.now(),
        payload: {
          description:
            payload.description?.slice(0, REMEMBERED_DESCRIPTION_MAX_CHARS) ??
            null,
          provider_name: payload.provider_name ?? null,
          thumbnail_url: payload.thumbnail_url ?? null,
          title: payload.title ?? null
        }
      },
      MAX_REMEMBERED_PAYLOADS
    );
  }

  scheduleWrite();
};

/** Test seam. */
export const resetLinkUnfurlMemoryForTests = (): void => {
  payloads = null;
  shapes = null;

  if (writeTimer !== null) {
    clearTimeout(writeTimer);
    writeTimer = null;
  }
};
