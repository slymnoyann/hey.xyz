import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const routesSource = readFileSync(join(root, "src/routes.tsx"), "utf8");

const joinRoute = (parent, child) => {
  if (!child || child === "/") {
    return parent || "/";
  }

  if (child.startsWith("/")) {
    return child.length > 1 ? child.replace(/\/$/, "") : "/";
  }

  if (!parent || parent === "/") {
    return `/${child}`;
  }

  return `${parent}/${child}`.replace(/\/{2,}/g, "/");
};

const findTagEnd = (source, start) => {
  let depth = 0;
  let quote = null;

  for (let index = start; index < source.length; index += 1) {
    const char = source[index];

    if (quote) {
      if (char === "\\") {
        index += 1;
        continue;
      }

      if (char === quote) {
        quote = null;
      }

      continue;
    }

    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      continue;
    }

    if (char === "{") {
      depth += 1;
      continue;
    }

    if (char === "}") {
      depth = Math.max(0, depth - 1);
      continue;
    }

    if (char === ">" && depth === 0) {
      return index + 1;
    }
  }

  return source.length;
};

const readPathAttr = (tag) => {
  const match = tag.match(/\bpath\s*=\s*(?:"([^"]+)"|'([^']+)')/);
  return match?.[1] ?? match?.[2] ?? null;
};

export const parseSpaPaths = (source) => {
  const paths = [];
  const stack = ["/"];
  let index = 0;

  while (index < source.length) {
    const rest = source.slice(index);
    const openAt = rest.indexOf("<Route");
    const closeAt = rest.indexOf("</Route>");

    if (openAt === -1 && closeAt === -1) {
      break;
    }

    if (closeAt !== -1 && (openAt === -1 || closeAt < openAt)) {
      if (stack.length > 1) {
        stack.pop();
      }

      index += closeAt + "</Route>".length;
      continue;
    }

    index += openAt;
    const tagEnd = findTagEnd(source, index);
    const tag = source.slice(index, tagEnd);
    const selfClosing = /\/\s*>$/.test(tag);
    const path = readPathAttr(tag);
    const parent = stack[stack.length - 1] ?? "/";
    const isIndex = /\bindex(?:\s|\/|>)/.test(tag) && !path;

    if (isIndex) {
      paths.push(parent);
    } else if (path && path !== "*") {
      paths.push(joinRoute(parent, path));
    }

    if (!selfClosing) {
      const next = path && path !== "*" ? joinRoute(parent, path) : parent;
      stack.push(next === "" ? "/" : next);
    }

    index = tagEnd;
  }

  return [...new Set(paths)];
};

const paramPattern = (name) => {
  if (name === "address") {
    return "0x[a-fA-F0-9]{40}";
  }

  if (name === "slug") {
    return "[A-Za-z0-9]+";
  }

  // A community: its address, or its readable slug (public/group-slugs.json).
  if (name === "group") {
    return "(?:0x[a-fA-F0-9]{40}|[a-z0-9][a-z0-9-]{0,59})";
  }

  if (name === "network") {
    return "[a-z0-9-]+";
  }

  if (name === "symbol") {
    return "[A-Za-z0-9.]+";
  }

  return "[^/]+";
};

export const pathToRegex = (path) => {
  const body = path
    .split("/")
    .map((segment) => {
      if (segment.startsWith(":")) {
        return paramPattern(segment.slice(1));
      }

      return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");

  return `#^${body}$#`;
};

const PRODUCTION_SHELL_EXCLUSIONS = new Set([
  "/__design_standard__",
  "/__surface_layers__"
]);
const paths = parseSpaPaths(routesSource).filter(
  (routePath) => !PRODUCTION_SHELL_EXCLUSIONS.has(routePath)
);
const patterns = paths.map(pathToRegex);

const php = `<?php

declare(strict_types=1);

/**
 * Generated from src/routes.tsx by script/generateSpaRoutes.mjs.
 * Do not edit by hand.
 */

function heySpaRoutePatterns(): array
{
    return [
${patterns.map((pattern) => `        '${pattern.replaceAll("'", "\\'")}'`).join(",\n")}
    ];
}

function heySpaRouteMatches(string $path): bool
{
    $path = $path === '/' ? '/' : rtrim($path, '/');

    foreach (heySpaRoutePatterns() as $pattern) {
        if (preg_match($pattern, $path) === 1) {
            return true;
        }
    }

    return false;
}
`;

writeFileSync(join(root, "public/og/routes.generated.php"), php);

const htaccessPath = join(root, "public/.htaccess");
const htaccess = readFileSync(htaccessPath, "utf8");
const begin = "  # BEGIN hey-spa-routes";
const end = "  # END hey-spa-routes";
const uriConds = paths
  .filter((path) => path !== "/")
  .map((path, index, list) => {
    const body = path
      .split("/")
      .map((segment) => {
        if (segment.startsWith(":")) {
          return paramPattern(segment.slice(1));
        }

        return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("/");
    const or = index < list.length - 1 ? " [OR]" : "";
    return `  RewriteCond %{REQUEST_URI} ^${body}/?$${or}`;
  });

const block = `${begin}
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
${uriConds.join("\n")}
  RewriteRule . /index.html [L]

  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /og/spa.php [L]
${end}`;

if (!htaccess.includes(begin) || !htaccess.includes(end)) {
  throw new Error("public/.htaccess is missing hey-spa-routes markers");
}

const next = htaccess.replace(new RegExp(`${begin}[\\s\\S]*?${end}`), block);
writeFileSync(htaccessPath, next);
console.log(`spa routes: ${paths.length}`);
