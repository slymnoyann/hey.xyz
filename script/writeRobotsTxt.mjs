import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");

const siteUrl = (
  process.env.SITEMAP_SITE_URL ??
  process.env.VITE_SITE_URL ??
  "https://hey.xyz"
).replace(/\/$/, "");

// `public/robots.txt` is the source of truth: it carries the crawler policy
// that ships with the SSR routes (stock and bridge sitemaps, /search). This
// script used to keep a second, older copy that overwrote the build output, so
// the deployed file silently dropped those sitemaps and blocked /search even
// though the stock pages are meant to be indexed.
const source = await readFile(
  path.join(ROOT_DIR, "public", "robots.txt"),
  "utf8"
);
const robotsTxt = source.replaceAll("https://hey.xyz", siteUrl);

await writeFile(path.join(DIST_DIR, "robots.txt"), robotsTxt, "utf8");
