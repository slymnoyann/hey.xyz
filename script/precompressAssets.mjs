/**
 * Writes a maximum-quality Brotli copy (`*.br`) next to every hashed text asset
 * in `dist/assets`. `public/.htaccess` serves it to browsers that accept it.
 * The server's own on-the-fly Brotli uses a fast, weaker level: the guest home
 * files are 553 KB that way and 474 KB here.
 *
 * Off unless `HEY_PRECOMPRESS=1`: a server that compresses the copy again would
 * send scripts no browser can run. The default build only writes a harmless
 * probe, `assets/br-probe.js`, to check the live server first
 * (docs/perf-ops-cache.md).
 */
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { brotliCompress, constants } from "node:zlib";

const compress = promisify(brotliCompress);
const ASSETS_DIR = join(import.meta.dirname, "..", "dist", "assets");
const MIN_BYTES = 1024;

const PROBE_NAME = "br-probe.js";
const PROBE_SOURCE = `// Brotli probe\n${"// hey ".repeat(400)}\n`;

await writeFile(join(ASSETS_DIR, PROBE_NAME), PROBE_SOURCE);

const isEnabled = process.env.HEY_PRECOMPRESS === "1";
const names = await readdir(ASSETS_DIR);
const sources = names.filter(
  (name) => /\.(?:js|mjs|css)$/.test(name) && (isEnabled || name === PROBE_NAME)
);
let before = 0;
let after = 0;

await Promise.all(
  names
    .filter((name) => name.endsWith(".br"))
    .map((name) => rm(join(ASSETS_DIR, name)))
);

await Promise.all(
  sources.map(async (name) => {
    const path = join(ASSETS_DIR, name);
    const source = await readFile(path);

    if (source.length < MIN_BYTES) {
      return;
    }

    const compressed = await compress(source, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
        [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
        [constants.BROTLI_PARAM_SIZE_HINT]: source.length
      }
    });

    await writeFile(`${path}.br`, compressed);
    before += source.length;
    after += compressed.length;
  })
);

console.log(
  `precompress-assets: ${sources.length} files, ${before >> 10} KB -> ${after >> 10} KB`
);
