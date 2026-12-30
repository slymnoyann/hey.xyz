import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const readJson = (filename) =>
  JSON.parse(readFileSync(path.join(rootDir, "src/data", filename), "utf8"));

const goneTerms = readJson("seoGoneProfiles.json").terms.map((term) =>
  String(term)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
);
const indexPolicy = readJson("seoIndexPolicy.json");

export const SEO_INDEX_POLICY = {
  autoUsernameMaxFollowers: Number(indexPolicy.autoUsernameMaxFollowers) || 50,
  minAccountAgeDays: Number(indexPolicy.minAccountAgeDays) || 30,
  minFeedActions: Number(indexPolicy.minFeedActions) || 3,
  minFollowers: Number(indexPolicy.minFollowers) || 5
};

export const normalizeSeoLabel = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

export const labelMatchesGoneTerm = (value) => {
  const normalized = normalizeSeoLabel(value);

  if (!normalized) {
    return false;
  }

  return goneTerms.some((term) => term.length > 0 && normalized.includes(term));
};

export const accountIsGone = (account) =>
  labelMatchesGoneTerm(account?.username?.localName) ||
  labelMatchesGoneTerm(account?.metadata?.name);

export const accountIsNew = (createdAt) => {
  const created = Date.parse(String(createdAt || ""));

  if (!Number.isFinite(created)) {
    return false;
  }

  const ageDays = (Date.now() - created) / 86_400_000;

  return ageDays < SEO_INDEX_POLICY.minAccountAgeDays;
};

export const accountIsLowEngagement = (stats) => {
  if (!stats) {
    return false;
  }

  return (
    stats.followers < SEO_INDEX_POLICY.minFollowers &&
    stats.feedActions < SEO_INDEX_POLICY.minFeedActions
  );
};

/**
 * Handles that read as generated in bulk: all digits (`31110`) or digit,
 * letter, digits (`0o124`, `0r509`). Same rule as heySeoUsernameLooksAutomated.
 */
export const usernameLooksAutomated = (localName) => {
  const name = String(localName || "").toLowerCase();

  return /^\d+$/.test(name) || /^\d[a-z]\d{2,5}$/.test(name);
};

/**
 * A profile is worth indexing only with something of its own on it: a post or
 * quote it wrote, or a bio. Unknown values (null) never noindex.
 */
export const accountHasNoOwnContent = (stats) =>
  Boolean(stats) &&
  typeof stats.originalPosts === "number" &&
  typeof stats.bio === "string" &&
  stats.originalPosts <= 0 &&
  stats.bio.trim() === "";

export const accountLooksAutomated = (stats) =>
  Boolean(stats) &&
  typeof stats.followers === "number" &&
  stats.followers < SEO_INDEX_POLICY.autoUsernameMaxFollowers &&
  usernameLooksAutomated(stats.localName);

export const shouldNoindexAccount = (createdAt, stats) =>
  accountIsNew(createdAt) ||
  accountIsLowEngagement(stats) ||
  accountHasNoOwnContent(stats) ||
  accountLooksAutomated(stats);

export const createdAtDay = (createdAt) => {
  const created = Date.parse(String(createdAt || ""));

  if (!Number.isFinite(created)) {
    return null;
  }

  return new Date(created).toISOString().slice(0, 10);
};
