import { loadEnv } from "vite";
import { createTranslateHandler } from "./translateHandler.mjs";

/**
 * Connect invokes middleware as `fn(req, res, next)` and ignores the returned
 * promise. Node 22 turns an unhandled rejection into an uncaught exception, so a
 * single rejected request (aborted body, provider error, cache failure) would
 * kill the dev/preview process. Every async route is therefore settled here.
 */
export const settleMiddlewareRoute = (res, error, message) => {
  console.error("Translate route failed:", error);

  if (res.headersSent) {
    res.end();
    return;
  }

  res.statusCode = 500;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ message }));
};

export const translateApiPlugin = () => {
  const attachMiddleware = (server, env) => {
    const handler = createTranslateHandler(env);

    server.middlewares.use("/api/translate", (req, res) => {
      handler(req, res).catch((error) => {
        settleMiddlewareRoute(res, error, "Translation request failed");
      });
    });
  };

  return {
    configurePreviewServer(server) {
      const env = loadEnv("production", process.cwd(), "");
      attachMiddleware(server, env);
    },
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), "");
      attachMiddleware(server, env);
    },
    name: "translate-api"
  };
};
