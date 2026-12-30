import { chmod, lstat, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");

// Vite copies `public/` with each file's local mode, and the deploy keeps it.
// A file that is `600` on this Mac (iCloud Desktop sync and some editors write
// them that way; git only tracks the exec bit, so it never shows up in a diff)
// lands on the server owner-only, and the web server answers 403. That is how
// `logo-boot.png`, `logo-icon.png`, `logo-touch.png` and the web manifest went
// missing in production. Make every real build artifact world-readable.
//
// Finder/iCloud conflict copies (`unfurl 2.php`, `logo 3.png`) are left as they
// are: they are stale duplicates, some of them PHP, and should not become
// reachable just because they sit in `dist/`. They are listed so they can be
// deleted.
const DUPLICATE_NAME = /^.+ \d+(\.[^.]+)?$/;

const fixed = [];
const duplicates = [];

const walk = async (dir) => {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isSymbolicLink()) {
      continue;
    }

    if (DUPLICATE_NAME.test(entry.name)) {
      duplicates.push(path.relative(DIST_DIR, fullPath));
      continue;
    }

    const { mode } = await lstat(fullPath);
    const wanted = entry.isDirectory() ? mode | 0o755 : mode | 0o644;

    if ((wanted & 0o777) !== (mode & 0o777)) {
      await chmod(fullPath, wanted & 0o777);
      fixed.push(path.relative(DIST_DIR, fullPath));
    }

    if (entry.isDirectory()) {
      await walk(fullPath);
    }
  }
};

await walk(DIST_DIR);

if (fixed.length > 0) {
  console.log(
    `normalize-dist-permissions: made ${fixed.length} path(s) world-readable:`
  );
  for (const file of fixed) {
    console.log(`  ${file}`);
  }
} else {
  console.log("normalize-dist-permissions: ok");
}

if (duplicates.length > 0) {
  console.warn(
    `normalize-dist-permissions: skipped ${duplicates.length} Finder/iCloud duplicate(s) (e.g. "${duplicates[0]}"). They are not build output; delete them before deploying.`
  );
}
