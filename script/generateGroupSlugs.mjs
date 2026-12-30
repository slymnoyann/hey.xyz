/**
 * Keeps `public/group-slugs.json`: readable community URLs (`/g/crypto`).
 *
 * The file is committed and only ever grows: an assigned slug never moves, so
 * every URL search engines learned keeps answering. Each run walks Lens's
 * groups and gives new ones a slug from their name. PHP (`og/group.php`), the
 * sitemap and the app all read the same file.
 *
 * A failed walk leaves the file as it was, so a build never loses slugs.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assignGroupSlugs, slugifyGroupName } from "./groupSlug.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const TARGET = path.join(ROOT_DIR, "public", "group-slugs.json");
const LENS_API_URL = "https://api.lens.xyz/graphql";
const SITE_URL = "https://hey.xyz";
const MAX_PAGES = 400;

const GROUPS_QUERY = `
  query GroupSlugs($request: GroupsRequest!) {
    groups(request: $request) {
      items {
        address
        timestamp
        metadata { name }
      }
      pageInfo { next }
    }
  }
`;

const STATS_QUERY = `
  query GroupSlugStats($request: GroupStatsRequest!) {
    groupStats(request: $request) { totalMembers }
  }
`;

const graphqlFetch = async (variables, query = GROUPS_QUERY) => {
  const response = await fetch(LENS_API_URL, {
    body: JSON.stringify({ query, variables }),
    headers: {
      "Content-Type": "application/json",
      Origin: SITE_URL,
      Referer: `${SITE_URL}/`,
      "User-Agent":
        "Mozilla/5.0 (compatible; HeySitemap/1.0; +https://hey.xyz/)"
    },
    method: "POST"
  });
  if (!response.ok) {
    throw new Error(
      `Lens GraphQL request failed with status ${response.status}`
    );
  }
  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join("; "));
  }
  return payload.data;
};

const readExisting = async () => {
  try {
    const parsed = JSON.parse(await readFile(TARGET, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const main = async () => {
  const existing = await readExisting();
  const groups = [];
  let cursor = null;

  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const data = await graphqlFetch({
        request: { cursor, orderBy: "LATEST_FIRST", pageSize: "FIFTY" }
      });
      for (const item of data.groups?.items ?? []) {
        groups.push({
          address: item?.address ?? "",
          name: item?.metadata?.name ?? null,
          timestamp: item?.timestamp ?? null
        });
      }
      cursor = data.groups?.pageInfo?.next ?? null;
      if (!cursor) {
        break;
      }
    }
  } catch (error) {
    console.warn(
      `[group-slugs] Lens walk failed (${error instanceof Error ? error.message : error}); keeping ${Object.keys(existing).length} existing slugs.`
    );
    return;
  }

  // Member counts only where a name is shared and the slug is still free:
  // that is the one decision they settle, and it keeps the walk cheap.
  const taken = new Set(Object.keys(existing));
  const assigned = new Set(Object.values(existing));
  const bySlug = new Map();
  for (const group of groups) {
    const slug = slugifyGroupName(group.name);
    if (!slug || taken.has(slug) || assigned.has(group.address.toLowerCase())) {
      continue;
    }
    bySlug.set(slug, [...(bySlug.get(slug) ?? []), group]);
  }
  for (const shared of bySlug.values()) {
    if (shared.length < 2) {
      continue;
    }
    for (const group of shared) {
      try {
        const stats = await graphqlFetch(
          { request: { group: group.address } },
          STATS_QUERY
        );
        group.members = Number(stats.groupStats?.totalMembers ?? 0);
      } catch {
        group.members = 0;
      }
    }
  }

  const next = assignGroupSlugs(existing, groups);
  const added = Object.keys(next).length - Object.keys(existing).length;
  await writeFile(TARGET, `${JSON.stringify(next, null, 2)}\n`, {
    mode: 0o644
  });
  console.log(
    `[group-slugs] ${groups.length} groups walked, ${Object.keys(next).length} slugs (+${added}).`
  );
};

await main();
