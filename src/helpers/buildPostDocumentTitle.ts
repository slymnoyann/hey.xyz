import { truncatePlainTextForShare } from "@/helpers/markdownToPlainText";
import { sanitizeUnpairedSurrogates } from "@/helpers/sanitizeUnpairedSurrogates";

export const POST_OG_TITLE_MAX = 60;
export const POST_OG_DESCRIPTION_MAX = 160;

interface BuildPostShareTitleInput {
  name?: string | null;
  username?: string | null;
}

interface BuildPostContentTitleInput extends BuildPostShareTitleInput {
  /**
   * Plain text the post says. Pass nothing for a post a guest cannot read or
   * one behind a content warning: its words must not reach a search result.
   */
  content?: string | null;
}

interface BuildPostDocumentTitleInput extends BuildPostContentTitleInput {
  fallbackTitle: string;
}

/** Shorter than this and the quote says nothing, so keep the share title. */
const POST_TITLE_MIN_EXCERPT = 12;
/** A long display name must leave the post's own words most of the line. */
const POST_TITLE_NAME_MAX = 20;

const localHandleFromUsername = (username?: string | null): string => {
  const handle = (username ?? "").replace(/^[@#]/, "").trim();

  return handle || "unknown";
};

/** X-style share title: `Hey News (@heynews) on Hey`. */
export const buildPostShareTitle = ({
  name,
  username
}: BuildPostShareTitleInput): string => {
  const handle = localHandleFromUsername(username);
  const suffix = ` (@${handle}) on Hey`;
  const displayName = (name ?? "").trim() || handle;
  const full = `${displayName}${suffix}`;

  if (full.length <= POST_OG_TITLE_MAX) {
    return sanitizeUnpairedSurrogates(full);
  }

  const nameBudget = POST_OG_TITLE_MAX - suffix.length;

  if (nameBudget < 2) {
    return sanitizeUnpairedSurrogates(
      truncatePlainTextForShare(`@${handle} on Hey`, POST_OG_TITLE_MAX)
    );
  }

  const truncated = `${truncatePlainTextForShare(displayName, nameBudget)}${suffix}`;

  if (truncated.length <= POST_OG_TITLE_MAX) {
    return sanitizeUnpairedSurrogates(truncated);
  }

  return sanitizeUnpairedSurrogates(
    `${truncated.slice(0, POST_OG_TITLE_MAX - 1).trimEnd()}…`
  );
};

/**
 * X-style post title that quotes the post: `Hey News on Hey: "Bitcoin…"`.
 *
 * Every post of an author used to share the profile's title, so search showed
 * thousands of identical results. Returns null when there is too little text
 * to quote. Mirrors `buildPostContentTitle()` in `public/og/bootstrap.php`,
 * which writes the same title into the HTML a crawler reads.
 */
export const buildPostContentTitle = ({
  content,
  name,
  username
}: BuildPostContentTitleInput): null | string => {
  const text = (content ?? "").replace(/\s+/g, " ").trim();

  if (!text) {
    return null;
  }

  const rawName = (name ?? "").replace(/\s+/g, " ").trim();
  const fullName = rawName || localHandleFromUsername(username);
  const displayName =
    fullName.length > POST_TITLE_NAME_MAX
      ? truncatePlainTextForShare(fullName, POST_TITLE_NAME_MAX - 1)
      : fullName;
  const suffix = ` · ${displayName} | Hey`;
  const budget = POST_OG_TITLE_MAX - suffix.length;

  if (budget < POST_TITLE_MIN_EXCERPT) {
    return null;
  }

  const excerpt =
    text.length <= budget ? text : truncatePlainTextForShare(text, budget - 1);

  return sanitizeUnpairedSurrogates(`${excerpt}${suffix}`);
};

/** Browser / OG document title for a post page (max 60 characters). */
export const buildPostDocumentTitle = ({
  content,
  fallbackTitle,
  name,
  username
}: BuildPostDocumentTitleInput): string => {
  const title =
    buildPostContentTitle({ content, name, username }) ??
    buildPostShareTitle({ name, username });

  return title || sanitizeUnpairedSurrogates(fallbackTitle);
};
