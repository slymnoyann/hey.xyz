#!/usr/bin/env node
/**
 * Fail the build if category sitemap indexes are missing/invalid, or
 * reference child urlset files that were not written.
 */
import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, "..", "dist");
const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';
const MAX_URLS_PER_FILE = 8000;

const CATEGORY_INDEXES = [
  {
    indexName: "sitemap-static.xml",
    leafPattern: /^sitemap-static-\d+\.xml$/
  },
  {
    indexName: "sitemap-profile.xml",
    leafPattern: /^sitemap-profiles-\d+\.xml$/
  },
  {
    indexName: "sitemap-group.xml",
    leafPattern: /^sitemap-groups-\d+\.xml$/
  },
  {
    indexName: "sitemap-post.xml",
    leafPattern: /^sitemap-posts-\d+\.xml$/
  },
  {
    indexName: "sitemap-video.xml",
    leafPattern: /^sitemap-videos-\d+\.xml$/
  }
];

const fail = (message) => {
  console.error(`check-sitemap-artifacts: ${message}`);
  process.exit(1);
};

const assertXmlDeclarationAtStart = (xml, label) => {
  if (xml.startsWith("\uFEFF")) {
    fail(`${label} has a UTF-8 BOM before the XML declaration`);
  }

  if (!xml.startsWith(XML_DECLARATION)) {
    const preview = JSON.stringify(xml.slice(0, 48));
    fail(
      `${label} must start with ${XML_DECLARATION} (no leading whitespace); got ${preview}`
    );
  }
};

const extractLocs = (xml) =>
  [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) =>
    match[1].trim()
  );

const countTags = (xml, tagName) => {
  const matches = xml.match(new RegExp(`<${tagName}[\\s>]`, "g"));
  return matches?.length ?? 0;
};

const validateCategoryIndex = async ({ indexName, leafPattern }) => {
  const indexPath = path.join(DIST_DIR, indexName);
  let indexXml;

  try {
    indexXml = await readFile(indexPath, "utf8");
  } catch {
    return null;
  }

  assertXmlDeclarationAtStart(indexXml, `dist/${indexName}`);

  if (!indexXml.includes("<sitemapindex")) {
    fail(`dist/${indexName} is not a <sitemapindex> document.`);
  }

  const locs = extractLocs(indexXml);

  if (locs.length === 0) {
    fail(`dist/${indexName} has no <loc> child sitemap entries.`);
  }

  for (const loc of locs) {
    let pathname;

    try {
      pathname = new URL(loc).pathname;
    } catch {
      fail(`invalid child sitemap loc in ${indexName}: ${loc}`);
    }

    const filename = path.basename(pathname);

    if (!leafPattern.test(filename)) {
      fail(
        `${indexName} references unexpected child sitemap filename: ${filename}`
      );
    }

    const childPath = path.join(DIST_DIR, filename);

    try {
      await access(childPath);
    } catch {
      fail(
        `missing child sitemap file: ${filename} (referenced by ${indexName})`
      );
    }

    const childXml = await readFile(childPath, "utf8");
    assertXmlDeclarationAtStart(childXml, filename);

    if (!childXml.includes("<urlset")) {
      fail(`${filename} must be a <urlset> leaf sitemap`);
    }

    if (childXml.includes("<sitemapindex")) {
      fail(`${filename} must not be a nested sitemapindex`);
    }

    const urlCount = countTags(childXml, "url");

    if (urlCount === 0) {
      fail(`${filename} urlset has no <url> entries`);
    }

    if (urlCount > MAX_URLS_PER_FILE) {
      fail(
        `${filename} has ${urlCount} URLs (max ${MAX_URLS_PER_FILE} per file)`
      );
    }
  }

  return locs.length;
};

const main = async () => {
  let distEntries;

  try {
    distEntries = await readdir(DIST_DIR);
  } catch {
    fail(
      `missing ${DIST_DIR}. Run full \`pnpm build\` (incremental Lens sitemap fetch).`
    );
  }

  if (distEntries.includes("sitemap.xml")) {
    fail(
      "legacy dist/sitemap.xml must not be written; use category indexes (sitemap-static.xml, sitemap-profile.xml, sitemap-group.xml, sitemap-post.xml, sitemap-video.xml)"
    );
  }

  let presentIndexes = 0;
  let totalLeaves = 0;

  for (const category of CATEGORY_INDEXES) {
    const leafCount = await validateCategoryIndex(category);

    if (leafCount === null) {
      continue;
    }

    presentIndexes += 1;
    totalLeaves += leafCount;
  }

  if (presentIndexes === 0) {
    fail(
      "no category sitemap indexes found in dist/. Run full `pnpm build` (incremental Lens sitemap fetch)."
    );
  }

  if (!distEntries.includes("sitemap-static.xml")) {
    fail("dist/sitemap-static.xml is required (static pages).");
  }

  console.log(
    `check-sitemap-artifacts: ok (${presentIndexes} category index(es), ${totalLeaves} leaf sitemap(s), leaves ≤${MAX_URLS_PER_FILE} URLs)`
  );
};

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
});
