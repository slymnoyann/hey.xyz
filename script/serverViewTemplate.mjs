/**
 * Turns a captured, marker-filled React render into templates PHP can fill.
 *
 * The capture replaces every visible field with a marker that names its
 * entity (`QQa3nameQQ` is account #3's name). Here each marker is mapped back
 * to a path inside the feed item it belongs to (`author.name`,
 * `quoteOf.author.name`), so PHP can fill the same row from any post with the
 * same shape. `shapeKey` has a byte-for-byte twin in serverView.inc.php.
 */

// Below 1000 so no locale adds a group separator; sums stay unique.
const STAT_MARKERS = {
  bookmarks: 271,
  comments: 211,
  downvotes: 259,
  quotes: 235,
  reposts: 223,
  upvotes: 247
};
const STAT_SUMS = { 458: "reposts+quotes" };

export const statMarker = (field, value) =>
  value > 0 && STAT_MARKERS[field] ? STAT_MARKERS[field] : value;

const mediaKind = (item) => {
  const type = String(item?.type ?? item?.__typename ?? "").toLowerCase();
  if (type.includes("video")) return "v";
  if (type.includes("audio")) return "a";
  return "i";
};

const mediaSignature = (metadata) => {
  if (!metadata) return "";
  const items = [];
  const main = metadata.image ?? metadata.video ?? metadata.audio;
  if (main) items.push(main);
  for (const attachment of metadata.attachments ?? []) items.push(attachment);
  return items.map(mediaKind).join("");
};

const postShape = (post, depth) => {
  if (!post) return "-";
  const metadata = post.metadata ?? {};
  const parts = [
    metadata.__typename ?? "?",
    post.feed?.group ? "g" : "",
    metadata.content ? "" : "e",
    metadata.contentWarning ? "w" : "",
    post.isDeleted ? "x" : "",
    `m${mediaSignature(metadata)}`
  ];
  if (depth === 0) {
    parts.push(`q(${post.quoteOf ? postShape(post.quoteOf, 1) : ""})`);
    parts.push(post.commentOn ? "c" : "");
  }
  return parts.join("");
};

/** Everything about a feed item that changes its markup, not its text. */
export const shapeKey = (item) =>
  item?.__typename === "Repost"
    ? `R:${postShape(item.repostOf, 0)}`
    : `P:${postShape(item, 0)}`;

/** Marker key → path of every Account, Group and Post inside a feed item. */
const entityPaths = (item, marker) => {
  const paths = { a: new Map(), g: new Map(), p: new Map() };
  const walk = (node, path, depth) => {
    if (!node || typeof node !== "object" || depth > 4) return;
    if (Array.isArray(node)) return;
    const typename = node.__typename;
    if (typename === "Account" && node.address) {
      const key = marker.accounts.get(String(node.address).toLowerCase());
      if (key !== undefined && !paths.a.has(key)) paths.a.set(key, path);
    } else if (
      (typename === "Group" || typename === "PostGroupInfo") &&
      node.address
    ) {
      const address = String(node.address).toLowerCase();
      const key =
        marker.groupByFake?.get(address) ?? marker.groups.get(address);
      if (key !== undefined && !paths.g.has(key)) paths.g.set(key, path);
    } else if ((typename === "Post" || typename === "Repost") && node.id) {
      const key = marker.posts.get(String(node.id));
      if (key !== undefined && !paths.p.has(key)) paths.p.set(key, path);
      // Apollo caches post metadata by its own id: a post can show the body
      // another post with the same metadata id was marked with.
      for (const [other, metadataId] of marker.postMetadata ?? []) {
        if (
          node.metadata?.id &&
          metadataId === node.metadata.id &&
          !paths.p.has(other)
        ) {
          paths.p.set(other, path);
        }
      }
    }
    for (const [name, value] of Object.entries(node)) {
      if (name === "metadata" || name === "__typename") continue;
      walk(value, path ? `${path}.${name}` : name, depth + 1);
    }
  };
  walk(item, "", 0);
  return paths;
};

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Replace the item's values with `{{kind:path}}` tokens. Returns the template
 * and the markers it could not place, which mean a path is missing above.
 */
export const tokenizeItem = (html, item, marker, { detail = false } = {}) => {
  const paths = entityPaths(item, marker);
  const missing = new Set();
  const at = (kind, key) => {
    const path = paths[kind].get(key);
    if (path === undefined) missing.add(`${kind}${key}`);
    return path ?? `?${kind}${key}`;
  };
  const join = (path, field) => (path ? `${path}.${field}` : field);
  // `data-cv-near` marks rows near the viewport at capture time (React
  // measures it); images settle into their loaded state. PHP sends neither.
  let out = html.replaceAll(
    " transition-opacity duration-200 ease-standard opacity-0",
    " opacity-100"
  );
  out = out.replaceAll(' data-cv-near=""', "");

  // The letter under an avatar (PostAvatar): the first character of the name.
  out = out.replace(
    /(<span aria-hidden="true">)Q(<\/span><img\b[^>]*?src="https:\/\/ik\.imagekit\.io\/lens\/[^"]*?QQa([a-z0-9]+?)picQQ)/g,
    (_, open, rest, key) => `${open}{{initial:${at("a", key)}}}${rest}`
  );

  // Images keep the transform React asked for: PHP rebuilds the URL with it.
  out = out.replace(
    /https:\/\/ik\.imagekit\.io\/lens\/(?:([^"/\s]+)\/)?QQ([apg])([a-z0-9]+?)(pic|cover|icon|m\d+cover|m\d+)QQ\.webp/g,
    (_, transform, kind, key, field) =>
      `{{img:${join(at(kind, key), field)}:${transform ?? ""}}}`
  );
  // Post bodies: the paragraph wrapper belongs to the markup renderer.
  out = out.replace(/<p>QQp([a-z0-9]+?)bodyQQ<\/p>/g, (_, key) => {
    const path = at("p", key);
    // PostBody keeps bold/italic only on the post page, never in a quote.
    const keep = detail && !/(^|\.)quoteOf(\.|$)/.test(path) ? 1 : 0;
    return `{{markup:${join(path, "body")}:k${keep}}}`;
  });
  // Account bios go through Markup too (AccountBioTranslatedMarkup).
  out = out.replace(
    /<p>QQa([a-z0-9]+?)bioQQ<\/p>/g,
    (_, key) => `{{markup:${join(at("a", key), "bio")}:k1}}`
  );
  out = out.replace(
    /QQ([apg])([a-z0-9]+?)(name|bio|loc|body)QQ/g,
    (_, kind, key, field) => `{{text:${join(at(kind, key), field)}}}`
  );
  // Premium badge right after an account's display name (PremiumBadge.tsx):
  // captured as Pro (profile) / Ultra (others) so every slot is present, then kept/swapped/dropped by PHP.
  out = out.replace(
    /(\{\{text:([^}]+?)\.name\}\}(?:<\/(?:span|a|h1|div)>){0,3}\s*)(<span\b[^>]*><img\b[^>]*src="https:\/\/static\.hey\.xyz\/(?:basic|pro|ultra)\.png"[^>]*><\/span>|<img\b[^>]*src="https:\/\/static\.hey\.xyz\/(?:basic|pro|ultra)\.png"[^>]*>)/g,
    (_, prefix, path, badge) => {
      const tokenized = badge
        .replace(
          /src="https:\/\/static\.hey\.xyz\/(?:basic|pro|ultra)\.png"/,
          `src="{{psrc:${path}}}"`
        )
        .replace(/\balt="[^"]*"/, `alt="{{palt:${path}}}"`)
        .replace(/\btitle="[^"]*"/, `title="{{ptitle:${path}}}"`);
      return `${prefix}<!--opt:pbadge:${path}-->${tokenized}<!--/opt:pbadge:${path}-->`;
    }
  );
  out = out.replace(
    /qqa([a-z0-9]+?)handle/g,
    (_, key) => `{{handle:${at("a", key)}}}`
  );

  // Ids, slugs and addresses of every entity in the item.
  const literal = (value, token) => {
    if (!value) return;
    out = out.replace(new RegExp(escapeRegExp(String(value)), "gi"), token);
  };
  const visitIds = (node, path, depth) => {
    if (!node || typeof node !== "object" || Array.isArray(node) || depth > 4)
      return;
    if (node.__typename === "Post" || node.__typename === "Repost") {
      literal(node.slug, `{{raw:${join(path, "slug")}}}`);
      literal(node.id, `{{raw:${join(path, "id")}}}`);
    }
    if (
      node.address &&
      node.__typename !== "App" &&
      node.__typename !== "PostFeedInfo"
    ) {
      literal(node.address, `{{raw:${join(path, "address")}}}`);
    }
    for (const [name, value] of Object.entries(node)) {
      if (name === "metadata") continue;
      visitIds(value, path ? `${path}.${name}` : name, depth + 1);
    }
  };
  visitIds(item, "", 0);

  // Translate controls: the runtime keeps them only for text that needs one.
  // A post's slot belongs to the body that follows it; the bio's to the bio
  // before it.
  out = out.replace(
    /(<span class="relative h-5 [^"]*" data-translate-slot="true">)([\s\S]*?)(?=\{\{markup:(?:([^}:]*)\.)?body:)/g,
    (_, open, rest, path) => `${open}{{trslot:${path ?? ""}}}${rest}`
  );
  out = out.replace(
    /(\{\{markup:([^}:]*)\.bio:k1\}\}<\/div><\/div><span class="[^"]*" data-bio-translate-slot="true">)/g,
    (whole, _start, path) => `${whole}{{trbio:${path}}}`
  );

  // Attachment frames (Attachments.tsx): sized by the runtime for the
  // reader's layout from the post's own metadata.
  out = out.replace(
    /<!--svframe-->(?=[\s\S]*?data-hey-attachment-uri="\{\{img:(?:([^}:]*)\.)?m0:)/g,
    (_, path) => `{{frame:${path ?? ""}:${detail ? "x" : ""}}}`
  );
  // Image width/height attributes are the metadata's (AttachmentImageTile).
  out = out.replace(
    /(data-hey-attachment-uri="\{\{img:((?:[^}:]*\.)?m\d+):\}\}"[\s\S]*?)(?=<\/button>)/g,
    (segment, _start, media) =>
      segment
        .replace(/ height="\d+"/g, ` height="{{dim:${media}:h}}"`)
        .replace(/ width="\d+"/g, ` width="{{dim:${media}:w}}"`)
  );

  // Profile details.
  out = out
    .replace(/QQjoinedQQ/g, "{{joined:account}}")
    .replace(/https:\/\/qqweb\.example\/qqpath/g, "{{link:web:href}}")
    .replace(/qqweb\.example\/qqpath/g, "{{link:web:label}}")
    .replace(/https:\/\/x\.com\/qqxhandle/g, "{{link:x:href}}")
    .replace(/@qqxhandle/g, "{{link:x:label}}");

  // Group links: PHP picks the slug from group-slugs.json when there is one.
  out = out.replace(
    /\/g\/\{\{raw:([^}]*?)\.address\}\}/g,
    (_, path) => `{{grouppath:${path}}}`
  );

  // Post time links: label, tooltip and the relative text.
  out = out.replace(
    /(<a\b[^>]*?)aria-label="[^"]*? · [^"]*"([^>]*?) title="[^"]*"([^>]*?href="\/posts\/\{\{raw:([^}]*?)\}\}"[^>]*>)[^<]*<\/a>/g,
    (_, start, middle, end, slugPath) => {
      const path = slugPath.replace(/\.?slug$/, "");
      return `${start}aria-label="{{timelabel:${path}}}"${middle} title="{{timetitle:${path}}}"${end}{{timeago:${path}}}</a>`;
    }
  );

  // Counters: DigitPopIn renders one span per digit; collapse them first.
  const statName = (number) =>
    Object.entries(STAT_MARKERS).find(([, value]) => value === number)?.[0] ??
    STAT_SUMS[number];
  out = out.replace(
    /(<span class="t-digit-group[^"]*")((?: title="[^"]*")?)>((?:<span class="t-digit"[^>]*>[^<]*<\/span>)+)<\/span>/g,
    (whole, open, _title, digits) => {
      const text = digits.replace(/<[^>]+>/g, "");
      const name = statName(Number(text));
      return name
        ? `${open}{{dtitle:${name}}}>{{digits:${name}}}</span>`
        : whole;
    }
  );
  out = out.replace(
    /\b(211|223|235|247|259|271|458)\b/g,
    (_, number) => `{{stat:${statName(Number(number))}}}`
  );

  return { html: out, missing: [...missing] };
};
