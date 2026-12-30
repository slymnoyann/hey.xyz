import { readGroupBootstrap } from "@/helpers/readGroupBootstrap";

/**
 * Readable community URLs: `/g/crypto` instead of `/g/0xEC49…`.
 *
 * The slugs live in `/group-slugs.json` (script/generateGroupSlugs.mjs; a slug
 * never moves once given). The server answers `/g/{slug}` and redirects the
 * address URL there, so the app only needs to:
 *  - resolve a slug in the path to the address every group query uses, and
 *  - build links with the slug when it knows one.
 *
 * The file is fetched once, lazily. Until it arrives links use the address
 * (the server redirects it), and a slug in the path is resolved from the page
 * bootstrap the server already sent, or by the fetch.
 */

const ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,59}$/;
const REGISTRY_URL = "/group-slugs.json";

const addressBySlug = new Map<string, string>();
const slugByAddress = new Map<string, string>();
const listeners = new Set<() => void>();
let version = 0;
let loadState: "idle" | "loading" | "done" = "idle";
let loadPromise: Promise<void> | null = null;

const notify = () => {
  version += 1;
  for (const listener of listeners) {
    listener();
  }
};

export const isGroupAddress = (value: string | null | undefined): boolean =>
  typeof value === "string" && ADDRESS_PATTERN.test(value);

export const isGroupSlug = (value: string | null | undefined): boolean =>
  typeof value === "string" &&
  !ADDRESS_PATTERN.test(value) &&
  SLUG_PATTERN.test(value);

export const registerGroupSlug = (slug: string, address: string): void => {
  const normalizedSlug = slug.trim().toLowerCase();
  const normalizedAddress = address.trim().toLowerCase();

  if (!(isGroupSlug(normalizedSlug) && isGroupAddress(normalizedAddress))) {
    return;
  }

  addressBySlug.set(normalizedSlug, normalizedAddress);
  slugByAddress.set(normalizedAddress, normalizedSlug);
};

export const getGroupSlug = (address: string | null | undefined) =>
  address ? (slugByAddress.get(address.trim().toLowerCase()) ?? null) : null;

/** `/g/{slug}` when the community has one, else `/g/{address}`. */
export const getGroupPath = (address: string, suffix = ""): string =>
  `/g/${getGroupSlug(address) ?? address}${suffix}`;

const seedFromBootstrap = (slug: string): void => {
  const bootstrap = readGroupBootstrap({});

  if (bootstrap?.slug && bootstrap.address && bootstrap.slug === slug) {
    registerGroupSlug(bootstrap.slug, bootstrap.address);
  }
};

/**
 * The address behind the `/g/…` segment: the segment itself when it is an
 * address, the registered address for a known slug, otherwise null.
 */
export const resolveGroupSegment = (
  segment: string | null | undefined
): string | null => {
  if (!segment) {
    return null;
  }

  if (isGroupAddress(segment)) {
    return segment;
  }

  const slug = segment.toLowerCase();

  if (!addressBySlug.has(slug)) {
    seedFromBootstrap(slug);
  }

  return addressBySlug.get(slug) ?? null;
};

/** The `/g/{segment}` of a pathname, or null outside community pages. */
export const readGroupPathSegment = (pathname: string): string | null => {
  const match = pathname.match(/^\/g\/([^/]+)/);

  return match?.[1] ? decodeURIComponent(match[1]) : null;
};

export const isGroupSlugRegistryLoaded = (): boolean => loadState === "done";

export const loadGroupSlugs = (): Promise<void> => {
  if (loadPromise) {
    return loadPromise;
  }

  loadState = "loading";
  loadPromise = fetch(REGISTRY_URL, { credentials: "omit" })
    .then((response) => (response.ok ? response.json() : null))
    .then((registry: unknown) => {
      if (registry && typeof registry === "object") {
        for (const [slug, address] of Object.entries(
          registry as Record<string, unknown>
        )) {
          if (typeof address === "string") {
            registerGroupSlug(slug, address);
          }
        }
      }
    })
    .catch(() => {
      // No registry: links keep the address URL, which still works.
    })
    .finally(() => {
      loadState = "done";
      notify();
    });

  return loadPromise;
};

export const subscribeGroupSlugs = (listener: () => void): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

export const getGroupSlugsVersion = (): number => version;
