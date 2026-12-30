/**
 * Routes `lazy` from "react" through `src/helpers/ssr/ssrLazy.ts` in every
 * module under `src/`, with that module's path as the id prefix. See that file
 * for why. Only the named import `lazy` is rewritten; `React.lazy` through a
 * namespace import is not used in this codebase (`check` below fails if it
 * appears, so it cannot silently miss SSR).
 */
import { relative } from "node:path";

const REACT_IMPORT = /import\s*\{([^}]*)\}\s*from\s*["']react["'];?/;
const WRAPPER = "src/helpers/ssr/ssrLazy.ts";

export const rewriteLazyImport = (code, file) => {
  const match = REACT_IMPORT.exec(code);

  if (!match) {
    return null;
  }

  const specifiers = match[1]
    .split(",")
    .map((specifier) => specifier.trim())
    .filter(Boolean);

  if (!specifiers.includes("lazy")) {
    return null;
  }

  const rest = specifiers.filter((specifier) => specifier !== "lazy");
  const reactImport = rest.length
    ? `import { ${rest.join(", ")} } from "react";`
    : "";

  return (
    code.slice(0, match.index) +
    `${reactImport}import { createSsrLazy as __heyCreateSsrLazy } from "@/helpers/ssr/ssrLazy";const lazy = __heyCreateSsrLazy(${JSON.stringify(file)});` +
    code.slice(match.index + match[0].length)
  );
};

export const ssrLazyPlugin = () => {
  let root = process.cwd();

  return {
    configResolved(config) {
      root = config.root;
    },
    enforce: "pre",
    name: "hey-ssr-lazy",
    transform(code, id) {
      const path = id.split("?")[0];

      if (!/\/src\/.*\.(tsx?|jsx?)$/.test(path) || path.endsWith(WRAPPER)) {
        return null;
      }

      if (/\bReact\.lazy\s*\(/.test(code)) {
        this.error(
          `${path}: use \`import { lazy } from "react"\`, not React.lazy (ssrLazy cannot see it)`
        );
      }

      const file = relative(root, path);
      const rewritten = rewriteLazyImport(code, file);

      return rewritten ? { code: rewritten, map: null } : null;
    }
  };
};

export default ssrLazyPlugin;
