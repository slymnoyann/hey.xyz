import { resolve } from "node:path";

/**
 * Emits `src/earlyFeed/entry.ts` as an extra chunk (without replacing the HTML
 * entry) and injects it as a module script before the main app entry.
 *
 * A second `<script type="module">` in `index.html` alone is folded into the
 * `$initial` / app-initial graph by Rolldown, so ranking cannot start until
 * React downloads. Overriding `rollupOptions.input` with only `earlyFeed`
 * also steals the SPA entry name — so we use `emitFile` instead.
 */
export const earlyFeedEntryPlugin = () => {
  const earlyFeedInput = resolve(
    import.meta.dirname,
    "../src/earlyFeed/entry.ts"
  );
  let earlyFeedRef = null;
  let earlyFeedSrc = null;

  return {
    apply: "build",
    async buildStart() {
      earlyFeedRef = this.emitFile({
        id: earlyFeedInput,
        name: "earlyFeed",
        type: "chunk"
      });
    },
    enforce: "pre",
    generateBundle() {
      if (!earlyFeedRef) {
        return;
      }

      const fileName = this.getFileName(earlyFeedRef);
      if (fileName) {
        earlyFeedSrc = `/${String(fileName).replace(/^\/+/, "")}`;
      }
    },
    name: "hey-early-feed-entry",
    transformIndexHtml: {
      handler(html) {
        // Dev /src path stays for `vite dev`; production injects the hashed asset.
        const withoutDev = html.replace(
          /<script\b[^>]*\bsrc="\/src\/earlyFeed\/entry\.ts"[^>]*><\/script>\s*/g,
          ""
        );

        if (!earlyFeedSrc) {
          return withoutDev;
        }

        const earlyTag = `<script type="module" crossorigin src="${earlyFeedSrc}"></script>`;

        if (withoutDev.includes(earlyFeedSrc)) {
          return withoutDev;
        }

        // Prefer inserting before the hashed main entry, not before vendor
        // modulepreload-turned-script tags if any appear.
        const mainEntry = withoutDev.match(
          /<script\b[^>]*\btype="module"[^>]*\bsrc="\/assets\/index-[^"]+\.js"[^>]*><\/script>/
        );

        if (mainEntry) {
          return withoutDev.replace(
            mainEntry[0],
            `${earlyTag}\n    ${mainEntry[0]}`
          );
        }

        return withoutDev.replace(
          /<script\b[^>]*\btype="module"[^>]*\bsrc="\/assets\/[^"]+\.js"[^>]*><\/script>/,
          `${earlyTag}\n    $&`
        );
      },
      order: "post"
    }
  };
};

export default earlyFeedEntryPlugin;
