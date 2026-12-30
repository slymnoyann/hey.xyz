/**
 * The question never got there, or nobody answered in time. That says nothing
 * about routes: a browser throws a TypeError for a request that did not leave.
 */
export const isCutOff = (error: unknown): boolean =>
  error instanceof TypeError ||
  (error instanceof DOMException && error.name === "TimeoutError");
