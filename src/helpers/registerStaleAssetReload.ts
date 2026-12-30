const RELOAD_FLAG_KEY = "hey:stale-asset-reload";
/** A reloaded tab must not reload again for the same deploy wave. */
const RELOAD_LOCK_MS = 60_000;
const DEV_RELOAD_LOCK_MS = 30_000;
const ASSET_URL_PATTERN =
  /https?:\/\/[^\s"'`)]+\.(?:m?js|cjs|tsx?|jsx?|css)(?:\?[^\s"'`)]*)?/i;
const ENTRY_SCRIPT_PATTERN = /<script[^>]*\bsrc="(\/assets\/[^"]+\.js)"/i;

const readMessage = (value: unknown): string => {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (value instanceof Error) {
    return value.message;
  }

  if (
    typeof value === "object" &&
    "message" in value &&
    typeof (value as { message: unknown }).message === "string"
  ) {
    return (value as { message: string }).message;
  }

  return "";
};

/** Exported for unit tests. */
export const isStaleAssetError = (value: unknown): boolean => {
  const message = readMessage(value);

  if (!message) {
    return false;
  }

  return (
    /Failed to fetch dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message) ||
    /error loading dynamically imported module/i.test(message) ||
    /Expected a JavaScript.*module script/i.test(message) ||
    /MIME type of ["']text\/html["']/i.test(message) ||
    /Loading chunk [\w-]+ failed/i.test(message) ||
    // Two chunks that evaluated in the wrong order surface as a plain
    // `TypeError: <minified> is not a function` from a module body, with no URL
    // in the message. Recovery still verifies the running entry hash before it
    // reloads, so an up-to-date tab is never refreshed for a real bug.
    /\bis not a function\b/i.test(message) ||
    /Minified React error/i.test(message)
  );
};

/** The chunk URL a failed import mentions, when the runtime includes it. */
export const extractStaleAssetUrl = (value: unknown): string | null =>
  readMessage(value).match(ASSET_URL_PATTERN)?.[0] ?? null;

/**
 * A 404/410, or a non-JS body served for a `.js` chunk, means the file is gone:
 * the tab holds an `index.html` from a previous deploy. 5xx is an origin hiccup
 * and says nothing about the build, so it must not trigger a reload loop.
 */
export const isStaleChunkResponse = (
  url: string,
  status: number,
  contentType: string
): boolean => {
  if (status === 404 || status === 410) {
    return true;
  }

  if (status >= 500) {
    return false;
  }

  return (
    /\.(?:m?js)(?:\?|$)/i.test(url) &&
    !/javascript|ecmascript/i.test(contentType)
  );
};

const isReloadLocked = (): boolean => {
  try {
    const raw = sessionStorage.getItem(RELOAD_FLAG_KEY);

    if (!raw) {
      return false;
    }

    const at = Number(raw);
    const lockMs = import.meta.env.DEV ? DEV_RELOAD_LOCK_MS : RELOAD_LOCK_MS;

    return Number.isFinite(at) && Date.now() - at < lockMs;
  } catch {
    return false;
  }
};

const lockReload = (): void => {
  try {
    sessionStorage.setItem(RELOAD_FLAG_KEY, String(Date.now()));
  } catch {
    // Private mode / blocked storage: a reload loop is still bounded by the
    // in-memory guard in recoverFromStaleAsset.
  }
};
const currentEntryScript = (): string | null =>
  document
    .querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]')
    ?.getAttribute("src") ?? null;

/**
 * `index.html` is served no-store, so a different entry hash means a deploy
 * landed after this tab booted. That is the one case where the running bundle
 * is provably stale even if the failed chunk's URL is unknown.
 */
const hasNewerDeploy = async (): Promise<boolean> => {
  try {
    const response = await fetch("/", { cache: "no-store" });

    if (!response.ok) {
      return false;
    }

    const deployed = (await response.text()).match(ENTRY_SCRIPT_PATTERN)?.[1];
    const current = currentEntryScript();

    return Boolean(current && deployed && deployed !== current);
  } catch {
    return false;
  }
};

const isAssetGone = async (url: string): Promise<boolean> => {
  try {
    const response = await fetch(url, { cache: "no-store" });

    return isStaleChunkResponse(
      url,
      response.status,
      response.headers.get("content-type") ?? ""
    );
  } catch {
    return false;
  }
};

/**
 * Dev counterpart of `isAssetGone`: the module serves fine but the tab could not
 * load it, which means the open document holds a module graph from before a
 * Vite restart / dependency re-bundle. A transform or compile error answers 5xx
 * (or a JSON error payload), and that must surface the Vite overlay instead of
 * reloading in a loop.
 */
const isModuleServableNow = async (url: string): Promise<boolean> => {
  try {
    const response = await fetch(url, { cache: "no-store" });

    if (!response.ok) {
      return false;
    }

    const contentType = response.headers.get("content-type") ?? "";

    return !/application\/json|text\/plain|text\/html/i.test(contentType);
  } catch {
    return false;
  }
};

let recoveryInFlight = false;

/**
 * Reload only when the running bundle (or dev module graph) is provably stale.
 *
 * Speculative prefetch failures, ad blockers, captive portals and transient
 * network errors all surface as "Failed to fetch dynamically imported module".
 * Reloading on those turned a harmless prefetch miss into a full page refresh.
 * Recovery now verifies the asset or the entry hash first.
 */
export const recoverFromStaleAsset = async (value: unknown): Promise<void> => {
  if (recoveryInFlight || isReloadLocked()) {
    return;
  }

  recoveryInFlight = true;

  try {
    const url = extractStaleAssetUrl(value);

    if (import.meta.env.DEV) {
      // Only a URL that loads cleanly right now indicates a stale graph; a
      // compile error must keep the error screen so the overlay is readable.
      if (!url || !(await isModuleServableNow(url))) {
        return;
      }

      try {
        sessionStorage.setItem(RELOAD_FLAG_KEY, String(Date.now()));
      } catch {
        //
      }

      window.location.reload();
      return;
    }

    const isStale = url ? await isAssetGone(url) : await hasNewerDeploy();

    if (!isStale) {
      return;
    }

    lockReload();
    window.location.reload();
  } finally {
    recoveryInFlight = false;
  }
};

/**
 * After cPanel/static deploys, open tabs may keep an old index.html that points
 * at deleted hashed chunks. Recovery reloads once so the browser picks up the
 * new shell. In dev the same hook covers Vite restarts and `optimizeDeps`
 * re-bundles, with a short lock so a real compile error cannot loop.
 */
export const registerStaleAssetReload = (): void => {
  if (typeof window === "undefined") {
    return;
  }

  // Let a later deploy in the same tab recover too, once this one is settled.
  window.setTimeout(
    () => {
      try {
        sessionStorage.removeItem(RELOAD_FLAG_KEY);
      } catch {
        //
      }
    },
    import.meta.env.DEV ? DEV_RELOAD_LOCK_MS : RELOAD_LOCK_MS
  );

  // Do not `preventDefault()`: the preload helper swallows the original error
  // when the event is cancelled, which turns a failed `React.lazy` import into
  // "undefined is not a function". Recovery runs independently below.
  window.addEventListener("vite:preloadError", (event) => {
    void recoverFromStaleAsset(event.payload);
  });

  window.addEventListener("unhandledrejection", (event) => {
    if (!isStaleAssetError(event.reason)) {
      return;
    }

    event.preventDefault();
    void recoverFromStaleAsset(event.reason);
  });

  // A chunk evaluated out of order throws from a synchronous module body, so
  // it reaches `error` and never `unhandledrejection`. `preventDefault()` stays
  // out of this path too: the console entry is the only trace of the failure.
  window.addEventListener("error", (event) => {
    const reason = event.error ?? event.message;

    if (!isStaleAssetError(reason)) {
      return;
    }

    void recoverFromStaleAsset(reason);
  });
};
