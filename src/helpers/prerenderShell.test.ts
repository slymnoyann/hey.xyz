import { describe, expect, it } from "vitest";
import {
  buildHomePrerenderSnippet,
  buildPostPrerenderSnippet,
  buildProfilePrerenderSnippet,
  PRERENDER_STYLE_CSS
} from "../../server/og/prerenderShell.mjs";

describe("prerenderShell", () => {
  it("keeps watch-page video visible until React marks the shell ready", () => {
    expect(PRERENDER_STYLE_CSS).toContain("[data-hey-watch-video]");
    expect(PRERENDER_STYLE_CSS).toContain("[data-hey-watch-video] p");
    expect(PRERENDER_STYLE_CSS).toContain(
      "#_hey_[data-hey-ui-ready]>[data-hey-watch-video]{display:none!important}"
    );
    expect(PRERENDER_STYLE_CSS).toContain("[data-hey-breadcrumbs]");
    expect(PRERENDER_STYLE_CSS).toContain(
      "#_hey_[data-hey-ui-ready]>[data-hey-breadcrumbs]{display:none!important}"
    );
    expect(PRERENDER_STYLE_CSS).toContain("[data-hey-content-image]");
    expect(PRERENDER_STYLE_CSS).toContain("[data-hey-cover-image]");
    expect(PRERENDER_STYLE_CSS).toContain(
      "[data-hey-content-image],[data-hey-cover-image]{display:none!important"
    );
    expect(PRERENDER_STYLE_CSS).toContain(
      "#_hey_:has([data-hey-lcp-media])>[data-hey-watch-video]{display:none!important}"
    );
    expect(PRERENDER_STYLE_CSS).not.toContain(
      "[data-hey-content-image]{display:block"
    );
    expect(PRERENDER_STYLE_CSS).not.toContain(
      "[data-hey-cover-image]{display:block"
    );
    expect(PRERENDER_STYLE_CSS).not.toContain("hey-pr--exiting");
  });

  it("builds a sr-only post snippet without AppShell chrome", () => {
    const html = buildPostPrerenderSnippet({
      authorName: "Ada",
      authorUrl: "https://hey.xyz/u/ada",
      avatarUrl: "https://example.com/a.png",
      contentHtml: "Hello world",
      headline: "Hello world",
      mediaUrl: "https://example.com/m.jpg",
      username: "ada"
    });

    expect(html).toContain("hey-pr--post");
    expect(html).toContain('class="hey-pr-sr"');
    expect(html).toContain("display:none!important");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("@ada");
    expect(html).toContain("Hello world");
    expect(html).toContain("https://example.com/m.jpg");
    expect(html).not.toContain("hey-pr-nav-rail");
    expect(html).not.toContain("hey-pr-sidebar");
    expect(html).not.toContain("hey-pr-bottom-nav");
    expect(html).not.toContain("Popüler topluluklar");
  });

  it("builds a sr-only profile snippet without AppShell chrome", () => {
    const html = buildProfilePrerenderSnippet({
      avatarUrl: "https://example.com/a.png",
      bio: "Builder",
      coverUrl: "https://example.com/c.jpg",
      handle: "ada",
      name: "Ada"
    });

    expect(html).toContain("hey-pr--profile");
    expect(html).toContain('class="hey-pr-sr"');
    expect(html).toContain("display:none!important");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("Ada");
    expect(html).toContain("@ada");
    expect(html).toContain("Builder");
    expect(html).toContain("https://example.com/c.jpg");
    expect(html).not.toContain("hey-pr-nav-rail");
    expect(html).not.toContain("hey-pr-pill-tabs");
  });

  it("builds a home snippet with sr-only SEO and no visual chrome", () => {
    const html = buildHomePrerenderSnippet({
      description: "Hey is decentralized social media"
    });

    expect(html).toContain("hey-pr--home");
    expect(html).toContain('class="hey-pr-sr"');
    expect(html).toContain("display:none!important");
    expect(html).toContain("Hey is decentralized social media");
    expect(html).not.toContain("hey-pr-nav-rail");
    expect(html).not.toContain("hey-pr-tabs");
    expect(html).not.toContain("hey-pr-feed-card");
    expect(html).not.toContain("Keşfet");
    expect(html).not.toContain("Giriş yap");
  });
});
