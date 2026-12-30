import { HEY_TREASURY, SITE_URL } from "@/data/constants";
import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";

interface DomainParamConfig {
  name: string;
  value: string;
}

const DOMAIN_PARAM_MAP: Record<string, DomainParamConfig> = {
  "highlight.xyz": { name: "referrer", value: HEY_TREASURY },
  "zora.co": { name: "referrer", value: HEY_TREASURY }
};

export const HEY_OUTBOUND_UTM_SOURCE = "hey.xyz";
export const HEY_OUTBOUND_UTM_MEDIUM = "social_media";

const isDomainMatch = (hostname: string, domain: string) =>
  hostname === domain || hostname.endsWith(`.${domain}`);

const isHeyOwnedHost = (hostname: string): boolean => {
  if (hostname === "hey.xyz" || hostname.endsWith(".hey.xyz")) {
    return true;
  }

  if (hostname === "localhost" || hostname.endsWith(".localhost")) {
    return true;
  }

  try {
    const siteHost = new URL(SITE_URL).hostname.toLowerCase();
    return hostname === siteHost || hostname.endsWith(`.${siteHost}`);
  } catch {
    return false;
  }
};

const injectReferrerToUrl = (url: string): string => {
  const sanitized = sanitizeHttpUrl(url);

  if (!sanitized) {
    return url;
  }

  let parsed: URL;

  try {
    parsed = new URL(sanitized);
  } catch {
    return url;
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");

  if (!isHeyOwnedHost(hostname)) {
    parsed.searchParams.set("utm_source", HEY_OUTBOUND_UTM_SOURCE);
    parsed.searchParams.set("utm_medium", HEY_OUTBOUND_UTM_MEDIUM);
  }

  const [, config] =
    Object.entries(DOMAIN_PARAM_MAP).find(([domain]) =>
      isDomainMatch(hostname, domain)
    ) || [];

  if (config) {
    parsed.searchParams.set(config.name, config.value);
  }

  return parsed.toString();
};

export default injectReferrerToUrl;
