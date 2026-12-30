import { SITE_URL } from "@/data/constants";

/**
 * `location.origin` for values that end up in markup (share links), under the
 * same contract as the other server assumptions: a server render answers the
 * site's own origin and records that it did; the guard paints server markup
 * only on that origin. In the browser without server markup it is the live
 * origin, as before.
 */
let recorded: { origin: string; read: boolean } | null = null;

/**
 * `origin` defaults to the production site; a local render service passes
 * its own (`HEY_SSR_ORIGIN`) so the guard can accept pages served there.
 */
export const beginServerOriginRecording = (origin: string = SITE_URL): void => {
  recorded = { origin, read: false };
};

/** The origin the render assumed, or null when it never read one. */
export const endServerOriginRecording = (): string | null => {
  const origin = recorded?.read ? recorded.origin : null;
  recorded = null;

  return origin;
};

export const readOriginForRender = (): string => {
  if (recorded) {
    recorded.read = true;
    return recorded.origin;
  }

  if (typeof location === "undefined") {
    throw new Error(
      "serverOrigin: origin read on the server outside a recorded render"
    );
  }

  return location.origin;
};
