/**
 * Lens lets every site read it, but does not say how long a browser may
 * remember that. So before nearly every JSON POST the browser first asks
 * (OPTIONS): one more round trip per tap on a phone. A plain-text body needs no
 * asking, and Lens reads it the same. A session token is a custom header, which
 * is always asked about, so signed-in requests stay as they are.
 */
const PLAIN_CONTENT_TYPE = "text/plain;charset=UTF-8";
/** What a server that insists on JSON answers. */
const REFUSED_STATUSES = new Set([400, 403, 406, 415]);

let isPlainRefused = false;

/** Never sent as plain text: a refusal is answered by sending again. */
const isMutation = (body: unknown): boolean =>
  typeof body === "string" && body.includes('"query":"mutation');

const lensFetch: typeof fetch = async (input, init) => {
  const headers = new Headers(init?.headers);

  if (
    isPlainRefused ||
    isMutation(init?.body) ||
    headers.has("X-Access-Token") ||
    headers.has("Authorization")
  ) {
    return fetch(input, init);
  }

  headers.set("content-type", PLAIN_CONTENT_TYPE);
  const response = await fetch(input, { ...init, headers });

  if (!REFUSED_STATUSES.has(response.status)) {
    return response;
  }

  isPlainRefused = true;
  return fetch(input, init);
};

export const resetLensFetchForTests = (): void => {
  isPlainRefused = false;
};

export default lensFetch;
