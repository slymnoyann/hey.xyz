import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const REPO_ROOT = fileURLToPath(new URL("../../", import.meta.url));

/**
 * Where `php -S` binds. Several candidates because a stale server from another
 * checkout can hold the first one.
 */
const PHP_PORTS = [47931, 47932, 47933];
const SERVER_TIMEOUT_MS = 30_000;

/**
 * Mirrors the `.htaccess` mapping the production host uses, so the handler is
 * reached at the same path the client fetches.
 */
const ROUTER_PHP = `<?php
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?? '/';

if (preg_match('#^/stocks/?$#', $path) === 1) {
    require ${JSON.stringify(path.join(REPO_ROOT, "public/stocks.php"))};
    return true;
}

if (preg_match('#^/stocks-sitemap/?$#', $path) === 1) {
    require ${JSON.stringify(path.join(REPO_ROOT, "public/stocks-sitemap.php"))};
    return true;
}

return false;
`;

interface PhpServer {
  child: ChildProcess;
  origin: string;
}

const phpAvailable = (): boolean => {
  try {
    execFileSync("php", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

/** Any HTTP answer at all proves the listener is up; a 404 counts. */
const waitForServer = async (
  origin: string,
  child: ChildProcess
): Promise<boolean> => {
  const deadline = Date.now() + 15_000;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      return false;
    }

    try {
      await fetch(`${origin}/`);
      return true;
    } catch {
      // The listener has not bound the port yet.
    }

    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  return false;
};

const startPhpServer = async (routerPath: string): Promise<PhpServer> => {
  for (const port of PHP_PORTS) {
    const child = spawn(
      "php",
      ["-S", `127.0.0.1:${port}`, "-t", "public", routerPath],
      { cwd: REPO_ROOT, stdio: "ignore" }
    );
    const origin = `http://127.0.0.1:${port}`;

    if (await waitForServer(origin, child)) {
      return { child, origin };
    }

    child.kill();
  }

  throw new Error(`php -S refused every candidate port (${PHP_PORTS})`);
};

/**
 * The dev server reaches `/stocks` through `server/phpStocksProxy.mjs`, which
 * forwards to this same `public/stocks.php`; Apache serves it in production.
 * That was not always so: the route used to have two implementations, and the
 * PHP one shipped without its final `stockSendJson` call — the symbol branch
 * computed `$stock`, fell off the end of the script, and PHP returned 200 with
 * an empty `text/html` body.
 *
 * The card could not tell that apart from "this token has no chart": the
 * request threw on `response.json()`, the query errored, and the detail fell
 * back to the catalog price — so the chart vanished with no error shown. The
 * dev proxy had always sent the payload, which is why the chart only ever
 * disappeared on the deployed site.
 *
 * So the handler is driven over real HTTP rather than through the proxy. Only an
 * end-to-end request catches a handler that builds a payload and never sends it.
 */
describe.skipIf(!phpAvailable())("the PHP /stocks endpoint", () => {
  let server: PhpServer | null = null;
  let tempDir = "";

  beforeAll(async () => {
    tempDir = mkdtempSync(path.join(tmpdir(), "hey-stocks-endpoint-"));
    const routerPath = path.join(tempDir, "router.php");
    writeFileSync(routerPath, ROUTER_PHP);
    server = await startPhpServer(routerPath);
  }, SERVER_TIMEOUT_MS);

  afterAll(() => {
    server?.child.kill();
    if (tempDir) {
      rmSync(tempDir, { force: true, recursive: true });
    }
  });

  const origin = (): string => {
    if (!server) {
      throw new Error("The PHP server did not start");
    }

    return server.origin;
  };

  /** Identity for every cashtag card comes from this one request. */
  it(
    "lists the catalog as JSON",
    async () => {
      const response = await fetch(`${origin()}/stocks`);

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain(
        "application/json"
      );
      const payload = await response.json();
      expect(Array.isArray(payload.ranges)).toBe(true);
      expect(Array.isArray(payload.tokens)).toBe(true);
    },
    SERVER_TIMEOUT_MS
  );

  /**
   * A negative answer is still an answer. `{"stock":null}` is how the client
   * learns the cashtag is not a tokenized stock at all.
   */
  it(
    "answers an unknown symbol with a JSON body, not an empty one",
    async () => {
      const response = await fetch(
        `${origin()}/stocks?symbol=NOTAREALSTOCK&range=1W`
      );

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain(
        "application/json"
      );
      const payload = await response.json();
      expect(payload).toHaveProperty("stock");
      expect(payload.stock).toBeNull();
    },
    SERVER_TIMEOUT_MS
  );

  it(
    "lists current stock searches in the sitemap",
    async () => {
      const response = await fetch(`${origin()}/stocks-sitemap`);

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/xml");
      const xml = await response.text();
      expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(
        true
      );
      expect(xml).toContain("https://hey.xyz/stock/CRCLc");
      expect(xml).not.toContain("/search?q=");
    },
    SERVER_TIMEOUT_MS
  );
});
