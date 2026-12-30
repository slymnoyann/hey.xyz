import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const unfurlCli = fileURLToPath(
  new URL("../script/unfurl-cli.php", import.meta.url)
);

const readUrlParam = (req) => {
  try {
    const requestUrl = new URL(req.url ?? "", "http://127.0.0.1");
    return requestUrl.searchParams.get("url") ?? "";
  } catch {
    return "";
  }
};

/**
 * One PHP process per request so dev and production share Embed.
 * The child may inherit a proxy; HeyBot does not use it (public/og/heyBot.inc.php).
 */
const runPhpUnfurl = (target) =>
  new Promise((resolve, reject) => {
    const child = spawn(
      "php",
      ["-d", "display_errors=stderr", unfurlCli, target],
      { env: process.env }
    );
    const stdout = [];
    const stderr = [];

    child.stdout.on("data", (chunk) => {
      stdout.push(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr.push(chunk);
    });
    child.on("error", reject);
    child.on("close", () => {
      const text = Buffer.concat(stdout).toString("utf8");
      const breakAt = text.indexOf("\n");
      const status = Number(breakAt === -1 ? text : text.slice(0, breakAt));
      const body = breakAt === -1 ? "" : text.slice(breakAt + 1);
      const errors = Buffer.concat(stderr).toString("utf8").trim();

      if (errors) {
        console.warn(`[unfurl] ${errors}`);
      }

      resolve({
        body,
        status: Number.isFinite(status) && status >= 100 ? status : 422
      });
    });
  });

const X_POST_IMAGE_PATH = /^(?:\/x-post-image)?\/(\d{1,19})\.png$/;
const X_POST_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

const xPostImageIdFromUrl = (url) => {
  const path = (url ?? "").split("?")[0];
  return path.match(X_POST_IMAGE_PATH)?.[1] ?? null;
};

/**
 * Serves the X post PNG from our origin. jf.x.com returns 403 when the
 * browser requests it from a third-party page.
 */
export const createXPostImageHandler = () => async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Cache-Control", "no-store");
    res.end();
    return;
  }

  const id = xPostImageIdFromUrl(req.url);

  if (!id) {
    res.statusCode = 404;
    res.setHeader("Cache-Control", "no-store");
    res.end();
    return;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`https://jf.x.com/images/post/${id}.png`, {
      headers: { accept: "image/png,image/*;q=0.8" },
      redirect: "manual",
      signal: controller.signal
    });
    const contentType = response.headers.get("content-type") ?? "";

    if (!response.ok || !contentType.startsWith("image/")) {
      res.statusCode = response.status === 404 ? 404 : 502;
      res.setHeader("Cache-Control", "no-store");
      res.end();
      return;
    }

    const bytes = Buffer.from(await response.arrayBuffer());

    if (
      bytes.byteLength === 0 ||
      bytes.byteLength > X_POST_IMAGE_MAX_BYTES ||
      bytes.subarray(0, 4).toString("hex") !== "89504e47"
    ) {
      res.statusCode = 502;
      res.setHeader("Cache-Control", "no-store");
      res.end();
      return;
    }

    res.statusCode = 200;
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=86400");
    res.setHeader("X-Content-Type-Options", "nosniff");

    if (req.method === "HEAD") {
      res.end();
      return;
    }

    res.end(bytes);
  } catch {
    res.statusCode = 502;
    res.setHeader("Cache-Control", "no-store");
    res.end();
  } finally {
    clearTimeout(timeoutId);
  }
};

export const unfurlApiPlugin = () => {
  const attachUnfurlMiddleware = (server) => {
    const imageHandler = createXPostImageHandler();

    server.middlewares.use((req, res, next) => {
      const path = (req.url ?? "").split("?")[0];

      if (!path.startsWith("/x-post-image/")) {
        next();
        return;
      }

      imageHandler(req, res).catch((error) => {
        console.error("X post image route failed:", error);

        if (res.headersSent) {
          res.end();
          return;
        }

        res.statusCode = 502;
        res.setHeader("Cache-Control", "no-store");
        res.end();
      });
    });

    server.middlewares.use("/unfurl", (req, res) => {
      const target = readUrlParam(req);

      runPhpUnfurl(target)
        .then(({ body, status }) => {
          if (res.headersSent) {
            res.end();
            return;
          }

          res.statusCode = status;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.end(body);
        })
        .catch((error) => {
          console.error("Unfurl route failed:", error);

          if (res.headersSent) {
            res.end();
            return;
          }

          res.statusCode = 422;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(
            JSON.stringify({
              detail: "php",
              error: "Upstream fetch failed",
              reason: "upstream"
            })
          );
        });
    });
  };

  return {
    configurePreviewServer: (server) => attachUnfurlMiddleware(server),
    configureServer: (server) => attachUnfurlMiddleware(server),
    name: "unfurl-api"
  };
};
