const IGNORED_CONSOLE_PATTERNS_ALWAYS: RegExp[] = [
  /WalletConnect Core is already initialized/,
  /emitting session_request.*without any listeners/,
  /pulse\.walletconnect\.org/,
  /core\/expirer/,
  /configured WalletConnect 'metadata\.url'/,
  /differs from the actual page url/,
  // Stale/duplicate relay history after WC reconnect or Light→Full provider swap.
  // WalletConnect: non-blocking when message is `No matching key. history: …`.
  /No matching key\. history:/,
  // Livepeer Mux metrics — Grove / direct MP4 URLs have no playback ID.
  /Not sending metrics since no playback ID/
];

const IGNORED_CONSOLE_PATTERNS_DEV: RegExp[] = [
  /Lit is in dev mode/,
  /Download the React DevTools/,
  /Download the Apollo DevTools/,
  /EIP1193 provider connection timeout/,
  /Aave Wallet.*Failed to establish/,
  /CursorBrowser.*Native dialog overrides/,
  /go\.apollo\.dev\/c\/err.*Post\.feed/,
  /go\.apollo\.dev\/c\/err.*PostRule/,
  /Unknown query named .* requested in refetchQueries/
];

const shouldIgnoreConsoleArgs = (
  args: unknown[],
  patterns: RegExp[]
): boolean => {
  const text = args
    .map((arg) => {
      if (typeof arg === "string") {
        return arg;
      }

      if (arg instanceof Error) {
        return `${arg.name}: ${arg.message}`;
      }

      try {
        return JSON.stringify(arg);
      } catch {
        return String(arg);
      }
    })
    .join(" ");

  return patterns.some((pattern) => pattern.test(text));
};

const installConsoleNoiseFilter = (
  patterns: RegExp[],
  methods: Array<"warn" | "error" | "log" | "info"> = ["warn", "error"]
): void => {
  for (const method of methods) {
    const original = console[method].bind(console);

    console[method] = (...args: unknown[]) => {
      if (shouldIgnoreConsoleArgs(args, patterns)) {
        return;
      }

      original(...args);
    };
  }
};

// WalletConnect Core logs this when a stale pending session_request is replayed
// before any modal listener is registered. Harmless third-party noise.
installConsoleNoiseFilter(IGNORED_CONSOLE_PATTERNS_ALWAYS, [
  "warn",
  "error",
  "log"
]);

if (import.meta.env.DEV) {
  // `console.info`/`console.log`, not just warn/error: React's DevTools banner
  // uses info() and Apollo's uses log(), so the default methods missed both.
  installConsoleNoiseFilter(IGNORED_CONSOLE_PATTERNS_DEV, [
    "warn",
    "error",
    "log",
    "info"
  ]);
}
