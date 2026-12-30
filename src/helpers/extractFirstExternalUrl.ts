import { Regex } from "@/data/regex";
import { isOfficialTld } from "@/helpers/officialTld";
import { heyPostSlugFromLink } from "@/helpers/parseHeyPostSlugFromUrl";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";

const BARE_DOMAIN_URL =
  /\b((?:https?:\/\/)?(?:[\w-]+\.)+[a-z]{2,}(?:\/[^\s<>"')\]]*)?)/gi;
const IMAGE_ATTACHMENT_PATH =
  /\.(?:avif|bmp|gif|heic|heif|jpe?g|png|svg|webp)$/i;

const parseLinkUrl = (raw: string): URL | null => {
  try {
    return new URL(raw.includes("://") ? raw : `https://${raw}`);
  } catch {
    return null;
  }
};

const isPrivateIpv4 = (hostname: string): boolean => {
  const parts = hostname.split(".");

  if (parts.length !== 4) {
    return false;
  }

  const octets = parts.map((part) => Number(part));

  if (
    octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)
  ) {
    return false;
  }

  const [first, second] = octets;

  if (first === 0 || first === 10 || first === 127) {
    return true;
  }

  if (first === 192 && second === 168) {
    return true;
  }

  if (first === 172 && second >= 16 && second <= 31) {
    return true;
  }

  return first === 169 && second === 254;
};

const isPrivateIpv6 = (hostname: string): boolean => {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  return (
    host === "::1" ||
    /^f[cd][0-9a-f]{0,2}:/i.test(host) ||
    host.startsWith("fe80:")
  );
};

/** Local and private hosts never become a preview card. */
export const isBlockedLinkPreviewHost = (raw: string): boolean => {
  const parsed = parseLinkUrl(raw);

  if (!parsed) {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local")
  ) {
    return true;
  }

  return isPrivateIpv4(hostname) || isPrivateIpv6(hostname);
};

/** A direct image address is a photo, not a link card. */
export const isImageAttachmentUrl = (raw: string): boolean => {
  const parsed = parseLinkUrl(raw);

  if (!parsed) {
    return false;
  }

  return IMAGE_ATTACHMENT_PATH.test(parsed.pathname);
};

const isPreviewableLink = (url: string): boolean =>
  !isBlockedLinkPreviewHost(url) &&
  !isImageAttachmentUrl(url) &&
  !heyPostSlugFromLink(url);

/** The first Hey post link in the text, in reading order. */
export const firstHeyPostLink = (
  content: string
): { slug: string; url: string } | null => {
  for (const url of extractExternalUrls(content)) {
    const slug = heyPostSlugFromLink(url);

    if (slug) {
      return { slug, url };
    }
  }

  return null;
};

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Drops a Hey post link from the text, keeping everything around it. Used when
 * a comment turns into a quote: the link moves into the quote card, so leaving
 * it in the body would repeat the same post twice.
 */
export const stripHeyPostLink = (content: string, url: string): string => {
  const bare = url.replace(/^https?:\/\//i, "");

  let next = content;

  for (const variant of [url, bare]) {
    const pattern = escapeRegExp(variant);

    // Markdown autolinks wrap the address in angle brackets: drop the node.
    next = next.replace(new RegExp(`<\\s*${pattern}\\s*>`, "gi"), " ");
    // The trailing guard keeps `/posts/abc` from eating `/posts/abcdef`.
    next = next.replace(new RegExp(`${pattern}(?![A-Za-z0-9])`, "gi"), " ");
  }

  return (
    next
      // An emptied autolink must not reach the editor as a bare "< >".
      .replace(/<\s*>/g, " ")
      .replace(/[^\S\n]{2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
};

const trimTrailingPunctuation = (value: string): string =>
  value.replace(/[.,;:!?)]+$/g, "");

const bareDomainHasUppercaseTld = (hostname: string): boolean => {
  const tld = hostname.split(".").pop();

  if (!tld) {
    return false;
  }

  return /[A-Z]/.test(tld);
};

const normalizeBareDomainUrl = (raw: string): string | null => {
  let candidate = trimTrailingPunctuation(raw);
  const hostnameOnly =
    candidate
      .replace(/^https?:\/\//i, "")
      .split("/")[0]
      ?.split(":")[0] ?? "";

  if (bareDomainHasUppercaseTld(hostnameOnly)) {
    return null;
  }

  const labels = hostnameOnly.split(".").filter(Boolean);
  const firstLabel = labels[0] ?? "";
  const tld = labels.at(-1) ?? "";

  // Protocol-less domains follow the public suffix list: the first label
  // starts with a letter, and the last label is an IANA TLD. `test.js` and
  // `v1.2.3` are not links. `readme.md` is, because `.md` is a real TLD.
  if (!/^[A-Za-z]/.test(firstLabel) || !isOfficialTld(tld)) {
    return null;
  }

  if (!candidate.includes("://")) {
    candidate = `https://${candidate}`;
  }

  try {
    const url = new URL(candidate);
    if (!url.hostname.includes(".")) {
      return null;
    }

    return candidate;
  } catch {
    return null;
  }
};

const normalizeUrlForComparison = (url: string): string => {
  try {
    const parsed = new URL(url.includes("://") ? url : `https://${url}`);

    return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return url.toLowerCase();
  }
};

export const extractExternalUrls = (content: string): string[] => {
  const trimmed = content.trim();
  if (!trimmed) {
    return [];
  }

  const seen = new Set<string>();
  const urls: string[] = [];
  let bareDomainContent = trimmed;

  const httpsRegex = new RegExp(Regex.url.source, Regex.url.flags);
  for (const match of trimmed.matchAll(httpsRegex)) {
    const normalized = trimTrailingPunctuation(match[0]);
    if (!normalized) {
      continue;
    }

    const comparisonKey = normalizeUrlForComparison(normalized);
    if (seen.has(comparisonKey)) {
      continue;
    }

    seen.add(comparisonKey);
    urls.push(normalized);
    bareDomainContent = bareDomainContent.replace(match[0], " ");
  }

  for (const match of bareDomainContent.matchAll(BARE_DOMAIN_URL)) {
    const start = match.index ?? 0;

    // `ali@gmail.com` is an email. The domain after `@` is not a link.
    if (bareDomainContent[start - 1] === "@") {
      continue;
    }

    const normalized = normalizeBareDomainUrl(match[1]);
    if (!normalized) {
      continue;
    }

    const comparisonKey = normalizeUrlForComparison(normalized);
    if (seen.has(comparisonKey)) {
      continue;
    }

    seen.add(comparisonKey);
    urls.push(normalized);
  }

  return urls;
};

export const resolveLinkPreviewUrl = (
  content: string,
  sharingLink?: string | null
): string | null => {
  if (sharingLink) {
    const safeSharingLink = sanitizeHttpUrl(String(sharingLink));

    if (!safeSharingLink || !isPreviewableLink(safeSharingLink)) {
      return null;
    }

    return safeSharingLink;
  }

  const url = extractExternalUrls(content).find(isPreviewableLink);

  if (!url) {
    return null;
  }

  return sanitizeHttpUrl(url);
};

/** The one image address in the text, when it should become an attachment. */
export const resolveImageAttachmentUrl = (content: string): string | null => {
  const urls = extractExternalUrls(content).filter(
    (url) => isImageAttachmentUrl(url) && !isBlockedLinkPreviewHost(url)
  );

  if (urls.length !== 1) {
    return null;
  }

  return urls[0] ?? null;
};

const linkOccurrenceEnd = (content: string, url: string): number | null => {
  const bare = url.replace(/^https?:\/\//i, "");
  const haystack = content.toLowerCase();
  let end: number | null = null;

  for (const variant of [url.toLowerCase(), bare.toLowerCase()]) {
    const index = haystack.indexOf(variant);

    if (index === -1) {
      continue;
    }

    const variantEnd = index + variant.length;
    end = end === null ? variantEnd : Math.min(end, variantEnd);
  }

  return end;
};

/**
 * A pasted link can preview immediately. A typed link waits until it is
 * followed by a space, or punctuation and a space, or the text after it
 * stops changing.
 */
export const shouldRevealComposerLink = (input: {
  nextContent: string;
  previousContent: string;
  url: string;
}): boolean => {
  const added = input.nextContent.length - input.previousContent.length;

  if (added > 1) {
    return true;
  }

  const end = linkOccurrenceEnd(input.nextContent, input.url);

  if (end === null) {
    return false;
  }

  const after = input.nextContent.slice(end);

  if (/^\s/.test(after) || /^[.,;:!?]\s/.test(after)) {
    return true;
  }

  const previousEnd = linkOccurrenceEnd(input.previousContent, input.url);

  if (previousEnd === null) {
    return false;
  }

  return input.previousContent.slice(previousEnd) === after;
};

export const extractFirstExternalUrl = (content: string): string | null => {
  const urls = extractExternalUrls(content);
  const first = urls[0];

  if (!first) {
    return null;
  }

  return sanitizeHttpUrl(first);
};
