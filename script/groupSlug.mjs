/**
 * The readable part of a community URL: `/g/crypto` for "Crypto".
 *
 * Shared by the slug registry script and its tests. Kept dependency-free so
 * the client helper can mirror it byte for byte.
 */

const LETTER_FOLDS = new Map([
  ["ı", "i"],
  ["ß", "ss"],
  ["ø", "o"],
  ["æ", "ae"],
  ["œ", "oe"],
  ["đ", "d"],
  ["ð", "d"],
  ["ł", "l"],
  ["þ", "th"]
]);

export const GROUP_SLUG_MAX_LENGTH = 60;
export const GROUP_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;
const ADDRESS_PATTERN = /^0x[a-f0-9]{40}$/i;

/** A group name as a URL segment, or null when nothing readable is left. */
export const slugifyGroupName = (name) => {
  if (typeof name !== "string") {
    return null;
  }

  let folded = name
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase();
  folded = [...folded].map((char) => LETTER_FOLDS.get(char) ?? char).join("");

  let slug = folded.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

  if (slug.length > GROUP_SLUG_MAX_LENGTH) {
    const cut = slug.slice(0, GROUP_SLUG_MAX_LENGTH);
    const lastDash = cut.lastIndexOf("-");
    slug = (lastDash > 20 ? cut.slice(0, lastDash) : cut).replace(/-+$/g, "");
  }

  if (
    slug.length < 2 ||
    !/[a-z]/.test(slug) ||
    ADDRESS_PATTERN.test(slug) ||
    !GROUP_SLUG_PATTERN.test(slug)
  ) {
    return null;
  }

  return slug;
};

/**
 * Adds slugs for new groups without ever moving an existing one: a URL that
 * search engines and links already know must keep working. When two groups
 * share a name, the one with the most members takes the slug (the oldest on a
 * tie) and the others keep their address URL.
 *
 * @param {Record<string, string>} existing slug -> lowercase address
 * @param {Array<{address: string, members?: number | null, name: string | null, timestamp: string | null}>} groups
 * @returns {Record<string, string>} slug -> lowercase address, sorted by slug
 */
export const assignGroupSlugs = (existing, groups) => {
  const bySlug = new Map(Object.entries(existing ?? {}));
  const assignedAddresses = new Set(
    [...bySlug.values()].map((address) => address.toLowerCase())
  );

  const candidates = [...groups]
    .filter((group) => group?.address && ADDRESS_PATTERN.test(group.address))
    .sort(
      (left, right) =>
        (right.members ?? 0) - (left.members ?? 0) ||
        String(left.timestamp ?? "").localeCompare(
          String(right.timestamp ?? "")
        )
    );

  for (const group of candidates) {
    const address = group.address.toLowerCase();
    if (assignedAddresses.has(address)) {
      continue;
    }
    const slug = slugifyGroupName(group.name);
    if (!slug || bySlug.has(slug)) {
      continue;
    }
    bySlug.set(slug, address);
    assignedAddresses.add(address);
  }

  return Object.fromEntries(
    [...bySlug.entries()].sort(([left], [right]) =>
      left.localeCompare(right, "en", { numeric: true })
    )
  );
};
