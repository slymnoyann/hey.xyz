/**
 * Runs inside the PHP server view, right after its markup and before the
 * first paint, to finish the parts PHP cannot know: post bodies (rendered with
 * the app's own markup parser) and times in the viewer's clock and zone.
 *
 * PHP leaves a comment where each belongs (`<!--sv-md:3-->`, `<!--sv-t:0-->`)
 * and the values in `<script type="application/json" id="_hey_sv_data">`.
 * Built to tmp/server-view/runtime.js by script/buildServerViewRuntime.mjs and
 * shipped as dist/og/server-view/runtime.js.
 */
import { buildPostTimestampLinkLabel } from "@/helpers/accessibleLinkLabels";
import formatRelativeOrAbsolute from "@/helpers/datetime/formatRelativeOrAbsolute";
import getMentions from "@/helpers/getMentions";
import getPostData from "@/helpers/getPostData";
import { formatLocaleDateTime } from "@/helpers/intl/formatLocaleDateTime";
import { withoutPreviewLink } from "@/helpers/isSameLinkAsPreview";
import { readSeededLinkPreview } from "@/helpers/linkPreviewSeed";
import {
  MOBILE_MAX_WIDTH_QUERY,
  resolveFeedViewportTier,
  TABLET_MAX_WIDTH_QUERY
} from "@/helpers/mobileFeedPerformance";
import type { FeedMediaFrameDensity } from "@/helpers/resolveFeedMediaFrame";
import { resolvePostLinkPreviewUrl } from "@/helpers/resolvePostLinkPreviewUrl";
import { shouldTranslatePostContent } from "@/helpers/translate/detectPostContentLanguage";
import {
  canLookUpStoredTranslation,
  lookupStoredTranslations
} from "@/helpers/translate/storedTranslationLookup";
import { pickUsableStoredTranslation } from "@/helpers/translate/storedTranslationUsability";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import type { Locale } from "@/i18n/types";
import type { PostMentionFragment } from "@/indexer/generated";
import type { PostMetadataLike } from "@/types/lensFragments";
import { applyAttachmentFrame } from "./attachmentFrame";
import { applyFeedTruncation } from "./feedTruncation";
import { linkPreviewCardHtml } from "./linkPreviewCard";
import { markupHtml } from "./markupHtml";

/** A post body (metadata as Lens returned it) or a bio (`c`, `g`). */
interface MarkupSlot {
  c?: string;
  /** In a quote: PostBody's quote clamp, not the feed one. */
  q?: 1;
  g?: 1;
  i?: 0 | 1;
  k?: 0 | 1;
  m?: PostMentionFragment[];
  mt?: PostMetadataLike;
}

/** A translate control: kept only for text that is not in the reader's language. */
interface TranslateSlot {
  c?: string;
  mt?: PostMetadataLike;
  /** Remove the whole span (bio) instead of emptying the slot (post). */
  r?: 1;
}

const slotContent = (slot: { c?: string; mt?: PostMetadataLike }): string =>
  slot.c ?? (getPostData(slot.mt ?? null)?.content || "");

interface TimeSlot {
  /** Full post detail timestamp (`fullPost` format, `<time>` element). */
  f?: 1;
  s: string;
  u: string;
}

interface FrameSlot {
  d: FeedMediaFrameDensity;
  mt: PostMetadataLike | null;
  /** On the post page (not a feed row). */
  x?: 0 | 1;
}

interface ServerViewSeed {
  e?: Record<string, string>;
  p?: Record<string, number>;
  pin?: Record<string, string>;
  tr?: Record<string, Record<string, string>>;
  v?: Record<string, number>;
}

interface ServerViewData {
  f: FrameSlot[];
  l: Locale;
  /** Supabase URL and anon key (public, as in the app bundle). */
  sb?: { k: string; u: string };
  /** Prefetched data for React caches so the handoff does not flash. */
  sd?: ServerViewSeed;
  /** post.showMore in the reader's language. */
  sm?: string;
  md: MarkupSlot[];
  t: TimeSlot[];
  tr: TranslateSlot[];
}

const seedWindow = (): ServerViewSeed => {
  const win = window as Window & { __HEY_SV_SEED__?: ServerViewSeed };
  win.__HEY_SV_SEED__ ??= {};
  return win.__HEY_SV_SEED__;
};

interface TranslatableBody {
  content: string;
  element: HTMLElement;
  value: MarkupSlot;
}

/** PostTranslatedMarkup keeps the original height for a translation this much shorter. */
const MAX_TRANSLATION_SHRINK_FLOOR_PX = 48;
const TRANSLATION_WAIT_MS = 4000;

/**
 * useTranslatedPostContent: a post in another language shows the stored
 * translation. Rows are read from the database (as the app's prefetch), so it
 * can only show a row that already exists and never bills a translation.
 */
const swapCachedTranslations = async (
  bodies: TranslatableBody[],
  data: ServerViewData
): Promise<void> => {
  if (!bodies.length || !data.sb?.u || !data.sb.k) {
    return;
  }

  const contents = bodies.map((body) => body.content.trim());
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TRANSLATION_WAIT_MS);
  let rows: Awaited<ReturnType<typeof lookupStoredTranslations>>;

  try {
    // A database read, not an Edge Function call: this ran on every server
    // view and was one of the larger shares of the function's quota.
    rows = await lookupStoredTranslations(
      contents.filter((content) => canLookUpStoredTranslation(content, data.l)),
      data.l,
      controller.signal,
      { anonKey: data.sb.k, url: data.sb.u }
    );
  } catch {
    return;
  } finally {
    clearTimeout(timer);
  }

  const results: { id?: string; translatedContent?: string }[] = [];

  contents.forEach((content, index) => {
    const row = pickUsableStoredTranslation(rows.get(content), content, data.l);

    if (row && !row.isNoop) {
      results.push({
        id: String(index),
        translatedContent: row.translatedContent
      });
    }
  });

  const seed = seedWindow();
  seed.tr ??= {};
  seed.tr[data.l] ??= {};

  for (const result of results) {
    const body = bodies[Number(result.id)];
    const translated = result.translatedContent?.trim();

    if (!body || !translated || translated === body.content.trim()) {
      continue;
    }

    seed.tr[data.l][body.content.trim()] = translated;

    // React may already be painting: still keep the translation in seed above,
    // skip mutating a removed server-view DOM.
    if (!document.getElementById("_hey_sv")) {
      continue;
    }

    const shell = body.element.closest<HTMLElement>("[data-feed-body-shell]");
    const before = shell?.getBoundingClientRect().height ?? 0;

    body.element.innerHTML = markupHtml(translated, {
      interactiveLinks: body.value.i !== 0,
      keepInlineEmphasis: body.value.k === 1,
      linkPreviewUrl: body.value.mt
        ? resolvePostLinkPreviewUrl({
            __typename: "Post",
            metadata: body.value.mt
          })
        : null,
      mentions: body.value.g ? getMentions(translated) : (body.value.m ?? [])
    });

    if (shell && before) {
      const shrink = before - shell.getBoundingClientRect().height;

      if (shrink > 0 && shrink <= MAX_TRANSLATION_SHRINK_FLOOR_PX) {
        shell.style.minHeight = `${Math.round(before)}px`;
      }
    }
  }
};

/** Feed rows on the first screen of any layout. */
const FIRST_SCREEN_ROWS = 3;
const SLICE_MS = 8;

const run = (): void => {
  const json = document.getElementById("_hey_sv_data");

  if (!json?.textContent) {
    return;
  }

  // PHP picks the layout from the hey_vw cookie (mobile without one). Remember
  // this window's for the next page; a layer for another width is dropped and
  // the splash under it stays until React paints.
  const tier = resolveFeedViewportTier({
    isMobile: window.matchMedia(MOBILE_MAX_WIDTH_QUERY).matches,
    isTablet: window.matchMedia(TABLET_MAX_WIDTH_QUERY).matches
  });
  // biome-ignore lint/suspicious/noDocumentCookie: PHP layout hint, not a token
  document.cookie = `hey_vw=${tier}; path=/; max-age=31536000; samesite=lax${
    location.protocol === "https:" ? "; secure" : ""
  }`;
  const layer = document.getElementById("_hey_sv");

  if (layer?.dataset.tier && layer.dataset.tier !== tier) {
    layer.remove();
    document.getElementById("hey-sv-style")?.remove();
    json.remove();
    return;
  }

  const data = JSON.parse(json.textContent) as ServerViewData;

  // A shared cache can hand this page to a reader of another language.
  if (layer && data.l !== getInitialLocale()) {
    layer.remove();
    document.getElementById("hey-sv-style")?.remove();
    json.remove();
    return;
  }

  if (data.sd && typeof data.sd === "object") {
    Object.assign(seedWindow(), data.sd);
  }
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_COMMENT
  );
  const slots: Comment[] = [];

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if ((node as Comment).data.startsWith("sv-")) {
      slots.push(node as Comment);
    }
  }

  const translatable: TranslatableBody[] = [];

  const fill = (slot: Comment): void => {
    const [kind, rawIndex] = slot.data.slice(3).split(":");
    const index = Number(rawIndex);
    const parent = slot.parentElement;

    if (!parent) {
      return;
    }

    if (kind === "md") {
      const value = data.md[index];

      if (value) {
        // As PostBody: the body is getPostData's content, links hide when the
        // preview card shows the same URL.
        const content = slotContent(value);
        const linkPreviewUrl = value.mt
          ? resolvePostLinkPreviewUrl({
              __typename: "Post",
              metadata: value.mt
            })
          : null;
        parent.innerHTML = markupHtml(content, {
          interactiveLinks: value.i !== 0,
          keepInlineEmphasis: value.k === 1,
          linkPreviewUrl,
          mentions: value.g ? getMentions(content) : (value.m ?? [])
        });
        // Feed rows (k0, not a quote) clamp long bodies like PostBody.
        if (value.mt && value.k !== 1 && value.q !== 1) {
          applyFeedTruncation(
            parent,
            withoutPreviewLink(content, linkPreviewUrl),
            tier,
            shouldTranslatePostContent(content, data.l),
            data.sm ?? ""
          );
        }
        // A cashtag's stock card may take the link card's place: React decides.
        if (linkPreviewUrl && !/\$[a-z]/i.test(content)) {
          const card = linkPreviewCardHtml(
            linkPreviewUrl,
            readSeededLinkPreview(linkPreviewUrl),
            { hostname: location.hostname, priority: index === 0 }
          );

          if (card) {
            parent
              .closest("[data-feed-body-shell]")
              ?.parentElement?.insertAdjacentHTML("afterend", card);
          }
        }
        if (shouldTranslatePostContent(content, data.l)) {
          translatable.push({ content, element: parent, value });
        }
      }

      return;
    }

    if (kind === "sc") {
      // FounderCommunities: scroll button and fade only when the strip overflows.
      const strip = parent.querySelector<HTMLElement>(":scope > ul");

      if (
        strip &&
        strip.scrollWidth - strip.clientWidth - strip.scrollLeft <= 8
      ) {
        parent.querySelector(":scope > button[aria-controls]")?.remove();
        strip.classList.remove(
          "[mask-image:linear-gradient(to_right,#000_0,#000_calc(100%-3.5rem),transparent)]",
          "md:pr-14"
        );
      }

      slot.remove();
      return;
    }

    if (kind === "f") {
      const value = data.f[index];

      if (value?.mt) {
        applyAttachmentFrame(parent, value.mt, value.d, tier, value.x === 1);
      }

      slot.remove();
      return;
    }

    if (kind === "tr") {
      const value = data.tr[index];

      if (value && !shouldTranslatePostContent(slotContent(value), data.l)) {
        if (value.r) {
          parent.remove();
        } else {
          parent.replaceChildren();
        }
      } else {
        slot.remove();
      }

      return;
    }

    if (kind === "t") {
      const value = data.t[index];

      if (value) {
        if (value.f === 1) {
          const date = new Date(value.s);
          if (!Number.isNaN(date.getTime())) {
            parent.setAttribute("datetime", date.toISOString());
            parent.setAttribute(
              "title",
              new Intl.DateTimeFormat(data.l, {
                dateStyle: "full",
                timeStyle: "long"
              }).format(date)
            );
            parent.textContent = formatLocaleDateTime(
              value.s,
              "fullPost",
              data.l
            );
          }
          return;
        }
        const absolute = formatLocaleDateTime(
          value.s,
          "postTimestampTooltip",
          data.l
        );
        parent.setAttribute(
          "aria-label",
          buildPostTimestampLinkLabel(absolute, value.u)
        );
        parent.setAttribute("title", absolute);
        parent.textContent = formatRelativeOrAbsolute(
          new Date(value.s),
          data.l,
          Date.now()
        );
      }
    }
  };

  // The first screen is filled before it paints; the rows below it (still
  // skipped by content-visibility) in short slices, so the runtime never
  // holds the main thread in one long task.
  const rows = [...(layer?.querySelectorAll("[data-feed-post-id]") ?? [])];
  const later = new Set(rows.slice(FIRST_SCREEN_ROWS));
  const deferred: Comment[] = [];

  for (const slot of slots) {
    const row = slot.parentElement?.closest("[data-feed-post-id]");

    if (row && later.has(row)) {
      deferred.push(slot);
    } else {
      fill(slot);
    }
  }

  const finish = () => {
    json.remove();
    void swapCachedTranslations(translatable, data);
  };
  const drain = () => {
    const until = performance.now() + SLICE_MS;

    while (deferred.length && performance.now() < until) {
      const slot = deferred.shift();
      if (slot?.isConnected) fill(slot);
    }

    if (deferred.length) {
      setTimeout(drain, 0);
    } else {
      finish();
    }
  };

  if (deferred.length) {
    setTimeout(drain, 0);
  } else {
    finish();
  }
};

const start = (): void => {
  try {
    run();
  } catch (error) {
    // The PHP output stays as it is.
    console.warn("server view runtime", error);
  }
};

// PHP writes this script ahead of the layer and calls it right after the
// markup, so the page is finished before it is painted. The capture script
// adds it to a page that is already there.
if (document.getElementById("_hey_sv_data")) {
  start();
} else {
  (window as Window & { __HEY_SV_RUN__?: () => void }).__HEY_SV_RUN__ = start;
}
