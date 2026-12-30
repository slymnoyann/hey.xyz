/**
 * Engine-level failures are not advice a poster can act on. A minified
 * `i is not a function`, a React "Minified React error", or a chunk that never
 * loaded all end up in `errorToast` as free text, and the raw string used to be
 * shown unchanged — a Turkish user reported a comment failure whose toast read
 * exactly "i is not a function". These are matched so the toast can show a
 * localized sentence plus a refresh action instead.
 */
const INTERNAL_RUNTIME_PATTERNS: readonly RegExp[] = [
  /is not a function/i,
  /is not a constructor/i,
  /is not iterable/i,
  /^cannot read propert/i,
  /cannot destructure propert/i,
  /(?:undefined|null) is not an object/i,
  /^cannot access .+ before initialization/i,
  /minified react error/i,
  /^[A-Za-z_$][\w$.]* is not defined$/,
  /^unexpected token/i,
  /^script error\.?$/i,
  /failed to fetch dynamically imported module/i,
  /importing a module script failed/i,
  /loading chunk [\w-]+ failed/i,
  /chunkloaderror/i
];

/**
 * Transport failures with no user action behind them. Retrying is the whole
 * remedy, so they get the connection copy instead of the raw fetch text.
 */
const NETWORK_FAILURE_PATTERNS: readonly RegExp[] = [
  /^failed to fetch$/i,
  /^fetch failed$/i,
  /^load failed$/i,
  /network ?request failed/i,
  /^network error$/i,
  /received status code (?:429|5\d\d)/i,
  /^response not successful/i
];

export const isInternalRuntimeError = (message: string): boolean =>
  INTERNAL_RUNTIME_PATTERNS.some((pattern) => pattern.test(message.trim()));

export const isNetworkFailureMessage = (message: string): boolean =>
  NETWORK_FAILURE_PATTERNS.some((pattern) => pattern.test(message.trim()));
