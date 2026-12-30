const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

/** Inline on the article so paint cannot flash before the head style applies. */
export const PRERENDER_INLINE_HIDE_STYLE =
  "display:none!important;position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;clip-path:inset(50%)!important;border:0!important;white-space:nowrap!important;pointer-events:none!important";

/**
 * Same HTML for every client (no bot split). SEO text stays in the DOM but
 * never paints — boot logo / React own first paint.
 */
export const PRERENDER_STYLE_CSS = `
[data-hey-prerender]{display:none!important;position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;clip-path:inset(50%)!important;border:0!important;white-space:nowrap!important;pointer-events:none!important}
[data-hey-prerender] .hey-pr-sr,[data-hey-prerender] img{display:none!important}
#_hey_[data-hey-ui-ready]>[data-hey-prerender]{display:none!important;pointer-events:none!important}
[data-hey-watch-video]{display:block;box-sizing:border-box;width:min(100%,36.0625rem);margin:1.25rem auto 0;padding:0 .75rem}
[data-hey-watch-video] video{display:block;width:100%;height:auto;max-height:min(80vh,40rem);background:#000;border-radius:.75rem}
[data-hey-watch-video] p{margin:.5rem 0 0;font-size:.75rem;line-height:1.4;opacity:.72}
#_hey_[data-hey-ui-ready]>[data-hey-watch-video]{display:none!important}
#_hey_:has([data-hey-lcp-media])>[data-hey-watch-video]{display:none!important}
[data-hey-breadcrumbs]{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);clip-path:inset(50%);border:0;white-space:nowrap}
[data-hey-breadcrumbs] ol{margin:0;padding:0;list-style:none}
[data-hey-breadcrumbs] a{color:inherit}
#_hey_[data-hey-ui-ready]>[data-hey-breadcrumbs]{display:none!important}
[data-hey-content-image],[data-hey-cover-image]{display:none!important;position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;clip-path:inset(50%)!important;border:0!important;white-space:nowrap!important;pointer-events:none!important}
html[data-hey-app-failed] [data-hey-prerender]{display:block!important;position:static!important;width:auto!important;height:auto!important;max-width:40rem!important;margin:0 auto!important;padding:1rem 1.25rem 4rem!important;overflow:visible!important;clip:auto!important;clip-path:none!important;white-space:normal!important;pointer-events:auto!important;font:15px/1.5 system-ui,-apple-system,sans-serif;overflow-wrap:anywhere}
html[data-hey-app-failed] [data-hey-prerender] .hey-pr-sr{display:block!important}
html[data-hey-app-failed] [data-hey-prerender] img{display:block!important;max-width:100%;height:auto;border-radius:.75rem}
`.replaceAll("\n", "");

export const PRERENDER_STYLE_BLOCK = `<style id="hey-prerender-style">${PRERENDER_STYLE_CSS}</style>`;

const wrapArticle = (pageClass, inner) =>
  `<article data-hey-prerender class="hey-pr ${pageClass}" style="${PRERENDER_INLINE_HIDE_STYLE}" aria-hidden="true"><div class="hey-pr-sr">${inner}</div></article>`;

/** Home: hidden SEO DOM; React paints UI. */
export const buildHomePrerenderSnippet = ({
  description,
  extraHtml = "",
  navLinks = [],
  siteUrl
} = {}) => {
  const links = [
    siteUrl
      ? { href: `${siteUrl}/how-it-works`, label: "How Hey works" }
      : null,
    siteUrl
      ? { href: `${siteUrl}/social-payment`, label: "Social Payment" }
      : null,
    siteUrl ? { href: `${siteUrl}/community`, label: "Communities" } : null,
    ...navLinks
  ].filter(Boolean);

  const nav =
    links.length > 0
      ? `<ul>${links
          .map(
            (link) =>
              `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`
          )
          .join("")}</ul>`
      : "";

  const seo = `<h1>Hey</h1>${
    description ? `<p>${escapeHtml(description)}</p>` : ""
  }${nav}${extraHtml}`;
  return wrapArticle("hey-pr--home", seo);
};

export const buildPostPrerenderSnippet = ({
  authorName,
  authorUrl,
  avatarUrl,
  contentHtml,
  headline,
  mediaUrl,
  username
}) => {
  const body =
    contentHtml ||
    (headline ? escapeHtml(headline).replaceAll("\n", "<br />") : "");
  const name = escapeHtml(authorName || username || "Hey");
  const author = authorUrl
    ? `<p class="hey-pr-meta"><a href="${escapeHtml(authorUrl)}">${name}</a>${username ? ` · @${escapeHtml(username)}` : ""}</p>`
    : `<p class="hey-pr-meta">${name}${username ? ` · @${escapeHtml(username)}` : ""}</p>`;
  const avatar = avatarUrl
    ? `<img src="${escapeHtml(avatarUrl)}" alt="" width="44" height="44" decoding="async" />`
    : "";
  const media = mediaUrl
    ? `<img src="${escapeHtml(mediaUrl)}" alt="" width="520" height="520" decoding="async" />`
    : "";

  return wrapArticle(
    "hey-pr--post",
    `${avatar}${author}<h1>${body}</h1>${media}`
  );
};

export const buildProfilePrerenderSnippet = ({
  avatarUrl,
  bio,
  coverUrl,
  handle,
  name
}) => {
  const cover = coverUrl
    ? `<img src="${escapeHtml(coverUrl)}" alt="" width="1350" height="400" decoding="async" />`
    : "";
  const avatar = avatarUrl
    ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(name || handle || "")}" width="96" height="96" decoding="async" />`
    : "";
  const title = escapeHtml(name || handle || "Profil");
  const handleLine = handle
    ? `<p class="hey-pr-meta">@${escapeHtml(handle)}</p>`
    : "";
  const bioLine = bio
    ? `<p>${escapeHtml(bio).replaceAll("\n", "<br />")}</p>`
    : "";

  return wrapArticle(
    "hey-pr--profile",
    `${cover}${avatar}<h1>${title}</h1>${handleLine}${bioLine}`
  );
};

export const buildSimplePrerenderSnippet = ({ description, title }) => {
  const heading = escapeHtml(title || "Hey");
  const body = description ? `<p>${escapeHtml(description)}</p>` : "";
  return wrapArticle("hey-pr--simple", `<h1>${heading}</h1>${body}`);
};
