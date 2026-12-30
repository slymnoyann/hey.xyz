import { GIPHY_KEY } from "@/data/constants";
import type { TranslationKey } from "@/i18n/createTranslator";
import type { Locale } from "@/i18n/types";
import type { GifImage, IGif } from "@/types/giphy";

/** How many GIFs Giphy returns per API page. */
const GIPHY_PICKER_LIMIT = 50;

/** Stop paging Giphy once this many 16:9 GIFs are in one picker page. */
const GIPHY_PICKER_MIN_WIDESCREEN = 12;

/** Max Giphy requests used to fill one picker page. */
const GIPHY_PICKER_MAX_API_PAGES = 4;

/** 16:9 — picker only lists GIFs within this relative tolerance. */
const GIF_WIDESCREEN_ASPECT = 16 / 9;
const GIF_WIDESCREEN_ASPECT_TOLERANCE = 0.08;

export const GIPHY_QUERY_STALE_MS = 5 * 60 * 1000;

const GIPHY_API_BASE = "https://api.giphy.com/v1/gifs";

const GIPHY_PICKER_QUERY_KEY = "getGifsWidescreen";

/** Fallback search query when a category has no dedicated trending feed. */
export const GIPHY_DEFAULT_POPULAR_QUERY = "reactions";

export type GiphyPickerSource = "search" | "trending";

export const GIF_PICKER_GRID_CLASS = "grid grid-cols-3 gap-1";

interface GifFilter {
  emoji: string;
  id: string;
  labelKey: TranslationKey;
  query: string;
}

export const GIPHY_FILTERS: GifFilter[] = [
  {
    emoji: "🔥",
    id: "popular",
    labelKey: "home.composer.gifPopular",
    query: GIPHY_DEFAULT_POPULAR_QUERY
  },
  {
    emoji: "😂",
    id: "funny",
    labelKey: "home.composer.gifTopics.funny",
    query: "lol funny"
  },
  {
    emoji: "❤️",
    id: "love",
    labelKey: "home.composer.gifTopics.love",
    query: "love heart"
  },
  {
    emoji: "😊",
    id: "happy",
    labelKey: "home.composer.gifTopics.happy",
    query: "happy smile"
  },
  {
    emoji: "😢",
    id: "sad",
    labelKey: "home.composer.gifTopics.sad",
    query: "sad cry"
  },
  {
    emoji: "😮",
    id: "wow",
    labelKey: "home.composer.gifTopics.wow",
    query: "wow omg"
  },
  {
    emoji: "👏",
    id: "clap",
    labelKey: "home.composer.gifTopics.clap",
    query: "clap applause"
  },
  {
    emoji: "✅",
    id: "yes",
    labelKey: "home.composer.gifTopics.yes",
    query: "yes agree"
  }
];

/** Giphy `lang` — Tamil has no catalog, so search falls back to English. */
export const resolveGiphyLang = (locale: Locale): string => {
  if (locale === "zh") {
    return "zh-CN";
  }

  if (locale === "ta") {
    return "en";
  }

  return locale;
};

export const buildGiphyPickerQueryKey = (
  source: GiphyPickerSource,
  query: string,
  lang: string
) =>
  [
    GIPHY_PICKER_QUERY_KEY,
    source,
    source === "trending" ? "" : query,
    lang
  ] as const;

export interface GiphyPickerPage {
  gifs: IGif[];
  nextOffset: number | null;
}

const parseGifPixels = (
  image?: GifImage
): { height: number; width: number } | null => {
  if (!image) {
    return null;
  }

  const width = Number(image.width);
  const height = Number(image.height);

  if (!width || !height) {
    return null;
  }

  return { height, width };
};

const getGifNativeSize = (
  gif: IGif
): { height: number; width: number } | null =>
  parseGifPixels(gif.images.original) ||
  parseGifPixels(gif.images.downsized) ||
  parseGifPixels(gif.images.downsized_medium) ||
  parseGifPixels(gif.images.fixed_width) ||
  parseGifPixels(gif.images.fixed_width_small) ||
  parseGifPixels(gif.images.fixed_height_small) ||
  parseGifPixels(gif.images.preview_gif) ||
  parseGifPixels(gif.images.original_still);

/** True when the GIF's native frame is 16:9 (within tolerance). */
export const isGifWidescreen = (gif: IGif): boolean => {
  const size = getGifNativeSize(gif);

  if (!size) {
    return false;
  }

  const ratio = size.width / size.height;
  const delta = Math.abs(ratio - GIF_WIDESCREEN_ASPECT) / GIF_WIDESCREEN_ASPECT;

  return delta <= GIF_WIDESCREEN_ASPECT_TOLERANCE;
};

const fetchGiphyApiPage = async ({
  lang,
  offset,
  query,
  source
}: {
  lang: string;
  offset: number;
  query: string;
  source: GiphyPickerSource;
}): Promise<GiphyPickerPage> => {
  const params = new URLSearchParams({
    api_key: GIPHY_KEY,
    limit: String(GIPHY_PICKER_LIMIT),
    offset: String(offset),
    rating: "g"
  });

  if (source === "search") {
    params.set("lang", lang);
    params.set("q", query);
  }

  const path = source === "trending" ? "trending" : "search";
  const response = await fetch(`${GIPHY_API_BASE}/${path}?${params}`);

  if (!response.ok) {
    throw new Error(`HTTP error! Status: ${response.status}`);
  }

  const data = await response.json();
  const gifs = (data.data as IGif[]) ?? [];
  const pagination = data.pagination as
    | { count?: number; total_count?: number }
    | undefined;
  const count = pagination?.count ?? gifs.length;
  const nextOffset = offset + count;
  const total = pagination?.total_count;
  const hasMore =
    gifs.length > 0 &&
    (typeof total === "number"
      ? nextOffset < total
      : gifs.length >= GIPHY_PICKER_LIMIT);

  return {
    gifs,
    nextOffset: hasMore ? nextOffset : null
  };
};

export const fetchGiphyPickerGifs = async ({
  lang,
  offset = 0,
  query,
  source
}: {
  lang: string;
  offset?: number;
  query: string;
  source: GiphyPickerSource;
}): Promise<GiphyPickerPage> => {
  const widescreen: IGif[] = [];
  let currentOffset = offset;
  let nextOffset: number | null = null;

  for (let page = 0; page < GIPHY_PICKER_MAX_API_PAGES; page++) {
    const apiPage = await fetchGiphyApiPage({
      lang,
      offset: currentOffset,
      query,
      source
    });

    widescreen.push(...apiPage.gifs.filter(isGifWidescreen));
    nextOffset = apiPage.nextOffset;

    if (
      nextOffset == null ||
      widescreen.length >= GIPHY_PICKER_MIN_WIDESCREEN
    ) {
      break;
    }

    currentOffset = nextOffset;
  }

  return {
    gifs: widescreen,
    nextOffset
  };
};

/** Full-quality animated URL — never Giphy's 100/200px messaging thumbs. */
/** The picker cell is at most 180px wide, so the 200px rendition fills it. */
export const getGifPreviewUrl = (gif: IGif): string =>
  gif.images.fixed_width?.webp ||
  gif.images.fixed_width?.url ||
  gif.images.downsized?.webp ||
  gif.images.downsized?.url ||
  gif.images.downsized_medium?.webp ||
  gif.images.downsized_medium?.url ||
  gif.images.fixed_width_small?.webp ||
  gif.images.fixed_width_small?.url ||
  gif.images.fixed_height_small?.webp ||
  gif.images.fixed_height_small?.url ||
  gif.images.preview_gif?.url ||
  gif.images.original.webp ||
  gif.images.original.url ||
  gif.images.original_still?.url ||
  gif.images.original.url;

/** Original GIF file to attach and display in composer / feed / lightbox. */
export const getGifAttachmentUrl = (gif: IGif): string =>
  gif.images.original.url || getGifPreviewUrl(gif);

/** Native pixel size of the original GIF (matches `getGifAttachmentUrl`). */
const getGifPreviewSize = (
  gif: IGif
): { height: number; width: number } | null => getGifNativeSize(gif);

/** Native GIF size for the composer / feed attachment frame. */
export const getGifAttachmentSize = (
  gif: IGif
): { height: number; width: number } | null => getGifPreviewSize(gif);
