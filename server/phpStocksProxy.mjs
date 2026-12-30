import { spawn } from "node:child_process";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";

/**
 * Same-origin dev proxy for Coinbase Tokenized Stocks.
 *
 * The Coinbase listing API sends no `Access-Control-Allow-Origin`, so the
 * browser can never call it directly, and the chart series needs Base RPC reads
 * that must not reach the client bundle. Production answers `/stocks` from
 * `public/stocks.php` on Apache; this plugin spawns `php -S` with the shared
 * router and forwards the request, so dev and production run one implementation
 * instead of two that drift.
 *
 * - `GET /stocks` lists the tradable tokens plus the supported chart ranges.
 * - `GET /stocks?symbol=NFLXc&range=1D` returns one stock, or `stock: null` when
 *   the cashtag is not a Coinbase tokenized stock.
 *
 * The PHP process inherits this shell's environment, so `RELAY_API_KEY` and
 * `HEY_BASE_RPC_URL` are read the same way Apache reads them in production.
 * Failing to start PHP is reported rather than hidden: a 503 on the route is
 * louder than a silently blank price.
 */

const REPO_ROOT = fileURLToPath(new URL("../", import.meta.url));
const PHP_ROUTER_PATH = path.join(REPO_ROOT, "server", "phpStocksRouter.php");
const PHP_HOST = "127.0.0.1";
const PHP_PORT = 47940;
/**
 * `/api/chat/*` is the same-origin bridge to the hosted DM inbox
 * (`public/chat.php`). It shares this PHP server so dev runs the production
 * script rather than a Node copy.
 */
const STOCKS_PATTERN =
  /^\/(?:stocks(?:-sitemap)?\/?|stock-logo\/[A-Za-z0-9.-]{1,16}\.png|api\/chat\/(?:accept|download-file|ignore|login|logout|prepare-file|receive-file|send|thread|threads|attachments\/[0-9a-f-]{36}))$/;
const PHP_START_TIMEOUT_MS = 15_000;
/**
 * Vite reads `.env` but never exports it, while Apache hands PHP the real
 * environment. These are the only two the stocks route reads, so they are passed
 * across explicitly; anything else stays in the Node process where it belongs.
 */
const PHP_ENV_KEYS = ["RELAY_API_KEY", "HEY_BASE_RPC_URL", "BASE_RPC_URL"];

let phpChild = null;
let phpReady = null;

/** The dev server can exit without ever closing, which would orphan the child. */
process.once("exit", () => stopPhpServer());

const readPhpEnv = (env) => {
  const forwarded = {};

  for (const key of PHP_ENV_KEYS) {
    const value = String(env[key] ?? "").trim();

    if (value !== "") {
      forwarded[key] = value;
    }
  }

  return forwarded;
};

const probePhpServer = () =>
  new Promise((resolve) => {
    const socket = net.connect({ host: PHP_HOST, port: PHP_PORT });

    const settle = (isListening) => {
      socket.destroy();
      resolve(isListening);
    };

    socket.setTimeout(500);
    socket.once("connect", () => settle(true));
    socket.once("error", () => settle(false));
    socket.once("timeout", () => settle(false));
  });

const waitForPhpServer = async () => {
  const deadline = Date.now() + PHP_START_TIMEOUT_MS;

  while (Date.now() < deadline) {
    if (phpChild === null) {
      return false;
    }

    if (await probePhpServer()) {
      return true;
    }

    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  return false;
};

const stopPhpServer = () => {
  const child = phpChild;
  phpChild = null;
  phpReady = null;

  if (child !== null) {
    child.kill();
  }
};

const startPhpServer = (phpEnv) => {
  if (phpReady !== null) {
    return phpReady;
  }

  phpReady = (async () => {
    /**
     * A dev server killed outright leaves its listener behind, and the orphan
     * serves this same router. Reusing it beats spawning a second `php -S` that
     * cannot bind, exits at once, and would otherwise be read as "PHP is down"
     * while a working server answers on the port.
     */
    if (await probePhpServer()) {
      return true;
    }

    const child = spawn(
      "php",
      ["-S", `${PHP_HOST}:${PHP_PORT}`, "-t", "public", PHP_ROUTER_PATH],
      {
        cwd: REPO_ROOT,
        env: { ...process.env, ...phpEnv },
        stdio: "ignore"
      }
    );

    phpChild = child;

    child.once("error", stopPhpServer);
    child.once("exit", stopPhpServer);

    return waitForPhpServer();
  })();

  return phpReady;
};

const proxyToPhp = (req, res) =>
  new Promise((resolve) => {
    const upstream = http.request(
      {
        headers: {
          ...req.headers,
          host: `${PHP_HOST}:${PHP_PORT}`,
          // `chat.php` compares the browser's Origin with the host it addressed.
          "x-forwarded-host": req.headers.host ?? ""
        },
        host: PHP_HOST,
        method: req.method,
        path: req.url,
        port: PHP_PORT
      },
      (upstreamRes) => {
        res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
        upstreamRes.pipe(res);
        upstreamRes.once("end", resolve);
      }
    );

    upstream.once("error", () => {
      if (!res.headersSent) {
        res.statusCode = 502;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
      }

      res.end(JSON.stringify({ error: "The PHP dev server is unreachable" }));
      resolve();
    });

    req.pipe(upstream);
  });

const sendPhpUnavailable = (res) => {
  res.statusCode = 503;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify({ error: "php -S did not start" }));
};

const attachPhpStocksProxy = (server, phpEnv) => {
  server.middlewares.use((req, res, next) => {
    const pathname = (req.url ?? "").split("?")[0] ?? "";

    if (STOCKS_PATTERN.test(pathname) === false) {
      next();
      return;
    }

    void (async () => {
      const isReady = await startPhpServer(phpEnv);

      if (isReady === false) {
        sendPhpUnavailable(res);
        return;
      }

      await proxyToPhp(req, res);
    })().catch((error) => {
      // Same rule as every other dev route: a rejected handler must answer,
      // never bubble up as an unhandled rejection.
      console.error("Stocks proxy failed:", error);

      if (!res.headersSent) {
        res.statusCode = 502;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify({ error: "The PHP dev server is unreachable" }));
        return;
      }

      res.end();
    });
  });

  server.httpServer?.once("close", stopPhpServer);
};

export const phpStocksApiPlugin = () => ({
  configurePreviewServer(server) {
    attachPhpStocksProxy(
      server,
      readPhpEnv(loadEnv("production", process.cwd(), ""))
    );
  },
  configureServer(server) {
    attachPhpStocksProxy(
      server,
      readPhpEnv(loadEnv(server.config.mode, process.cwd(), ""))
    );
  },
  name: "php-stocks-api"
});
