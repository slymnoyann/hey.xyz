/**
 * Media queries during a server render, and the record that keeps the first
 * client frame identical to it.
 *
 * Several components branch on the viewport in JavaScript (`useMediaQuery`:
 * the navbar, the page sidebar, the feed's row tier, mobile-only feed cards).
 * A server cannot see the viewport, so it renders for one assumed device and
 * answers every query from that assumption. Each answer is recorded; the
 * record travels in the HTML, and before the server markup may paint, the
 * page checks every recorded query against the real `matchMedia`. One
 * mismatch and the server markup is never shown — the page renders on the
 * client exactly as it does today. During hydration React reads the same
 * recorded answers (`getServerSnapshot`), so hydration sees the frame the
 * server produced. A client render without server markup never calls this
 * path at all.
 */

export interface AssumedViewport {
  colorScheme: "dark" | "light";
  height: number;
  width: number;
}

/** A typical phone and a typical laptop; the request picks one. */
export const ASSUMED_VIEWPORTS = {
  desktop: { colorScheme: "light", height: 900, width: 1280 },
  mobile: { colorScheme: "light", height: 844, width: 390 }
} as const satisfies Record<string, AssumedViewport>;

export type AssumedViewportName = keyof typeof ASSUMED_VIEWPORTS;

const ROOT_FONT_SIZE_PX = 16;

const toPx = (value: string): number => {
  const match = /^(\d+(?:\.\d+)?)(px|rem|em)$/.exec(value.trim());

  if (!match) {
    throw new Error(`serverMediaQueries: unsupported length "${value}"`);
  }

  const amount = Number(match[1]);

  return match[2] === "px" ? amount : amount * ROOT_FONT_SIZE_PX;
};

const evaluateFeature = (
  feature: string,
  viewport: AssumedViewport
): boolean => {
  const scheme = /^\(\s*prefers-color-scheme\s*:\s*(dark|light)\s*\)$/.exec(
    feature.trim()
  );

  if (scheme) {
    return scheme[1] === viewport.colorScheme;
  }

  const match = /^\(\s*(min|max)-(width|height)\s*:\s*([^)]+)\)$/.exec(
    feature.trim()
  );

  if (!match) {
    // Anything else (hover, pointer, orientation, …) is not answered from an
    // assumption; the render fails and the page stays client-rendered.
    throw new Error(`serverMediaQueries: unsupported feature "${feature}"`);
  }

  const size = match[2] === "width" ? viewport.width : viewport.height;
  const limit = toPx(match[3]);

  return match[1] === "min" ? size >= limit : size <= limit;
};

/**
 * Evaluates the subset of media query syntax the app uses: comma-separated
 * alternatives of `and`-joined `(min|max)-(width|height): <length>` and
 * `(prefers-color-scheme: dark|light)` features, optionally behind `screen` /
 * `only screen`.
 */
export const evaluateMediaQuery = (
  query: string,
  viewport: AssumedViewport
): boolean =>
  query.split(",").some((alternative) => {
    const parts = alternative
      .trim()
      .replace(/^(only\s+)?screen\s+and\s+/i, "")
      .split(/\s+and\s+/i);

    return parts.every((part) => evaluateFeature(part, viewport));
  });

interface ServerMediaRecorder {
  answers: Map<string, boolean>;
  viewport: AssumedViewport;
}

let recorder: ServerMediaRecorder | null = null;

/** Server entry: render with this assumption, then read the record back. */
export const beginServerMediaRecording = (viewport: AssumedViewport): void => {
  recorder = { answers: new Map(), viewport };
};

export const endServerMediaRecording = (): Record<string, boolean> => {
  const answers = Object.fromEntries(recorder?.answers ?? []);
  recorder = null;

  return answers;
};

declare global {
  interface Window {
    /** Recorded server answers, present only on a page served with SSR. */
    __HEY_SSR_MEDIA__?: Record<string, boolean>;
  }
}

/**
 * `getServerSnapshot` for `useMediaQuery`. On the server: the assumption's
 * answer, recorded. During hydration: the recorded answer, which the guard has
 * already proven equal to the real one. Without either, the live answer — the
 * same value a client-only render would read.
 */
export const readServerMediaQuery = (query: string): boolean => {
  if (recorder) {
    const answer = evaluateMediaQuery(query, recorder.viewport);
    recorder.answers.set(query, answer);

    return answer;
  }

  if (typeof window !== "undefined") {
    const recorded = window.__HEY_SSR_MEDIA__?.[query];

    return typeof recorded === "boolean"
      ? recorded
      : window.matchMedia(query).matches;
  }

  throw new Error(
    `serverMediaQueries: "${query}" was read on the server outside a recorded render`
  );
};
