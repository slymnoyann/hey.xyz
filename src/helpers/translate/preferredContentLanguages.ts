/**
 * Languages the reader already knows, taken from the browser's own list.
 *
 * A Turkish reader whose browser is set to `["tr", "en"]` reads English posts
 * fine, so auto-translating them buys a model call and replaces text they were
 * already comfortable with. The manual translate button stays available, and a
 * reader who wants those posts translated can switch the preference off.
 */
const MAX_PREFERRED_LANGUAGES = 8;

let preferredLanguages: readonly string[] | null = null;

const toPrimarySubtag = (code: string): string =>
  code.trim().toLowerCase().split("-")[0];

const readBrowserLanguages = (): readonly string[] => {
  if (typeof navigator === "undefined") {
    return [];
  }

  const declared = navigator.languages?.length
    ? [...navigator.languages]
    : [navigator.language];

  const primary = declared
    .filter((code): code is string => typeof code === "string" && code !== "")
    .map(toPrimarySubtag)
    .filter(Boolean);

  return [...new Set(primary)].slice(0, MAX_PREFERRED_LANGUAGES);
};

export const getPreferredContentLanguages = (): readonly string[] => {
  preferredLanguages ??= readBrowserLanguages();

  return preferredLanguages;
};

export const isPreferredContentLanguage = (
  code: string | null | undefined
): boolean => {
  if (!code) {
    return false;
  }

  const primary = toPrimarySubtag(code);

  return getPreferredContentLanguages().includes(primary);
};

/** Test seam: the browser list is read once per page load. */
export const resetPreferredContentLanguages = (): void => {
  preferredLanguages = null;
};
