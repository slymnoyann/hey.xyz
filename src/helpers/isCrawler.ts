/**
 * Search and preview crawlers (Googlebot, Google's URL Inspection, Bingbot…).
 *
 * Crawler renderers fetch a limited number of resources per page and stop
 * after a short budget. Every optional chunk or side-effect request they spend
 * on toasts, snowfall, install prompts or view counters is one the page
 * content does not get, and in Google's live test that showed up as dozens of
 * "Other error" scripts and a blank screenshot. So optional work is skipped
 * for them. Call from effects and fetchers only, never during render: the
 * server render has no navigator and must match the client's first paint.
 */
// Named crawlers only: a bare "bot" also matches phone brands (CUBOT).
const CRAWLER_PATTERN =
  /Googlebot|crawler|spider|slurp|Google-InspectionTool|Google-PageRenderer|Storebot-Google|AdsBot-Google|Mediapartners-Google|bingbot|BingPreview|YandexBot|DuckDuckBot|Baiduspider|Applebot|facebookexternalhit|Twitterbot|LinkedInBot|Discordbot|Slackbot|TelegramBot|WhatsApp/i;

let cached: boolean | null = null;

export const isCrawlerUserAgent = (userAgent: string): boolean =>
  CRAWLER_PATTERN.test(userAgent);

export const isCrawler = (): boolean => {
  if (cached !== null) {
    return cached;
  }

  if (typeof navigator === "undefined") {
    return false;
  }

  // Not navigator.webdriver / HeadlessChrome: Playwright runs the e2e and
  // visual suites that way and must see the full chrome. Lighthouse is left
  // out too, so performance runs measure what visitors get.
  cached = isCrawlerUserAgent(navigator.userAgent ?? "");

  return cached;
};

export default isCrawler;
