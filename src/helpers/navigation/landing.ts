let hasLeftLanding = false;

/**
 * True while the reader is still on the page the visit began with. Only there
 * does everything else wait for the largest picture (that is what a first load
 * is measured by); a page opened from inside the app has nothing to wait for.
 */
export const isLandingPage = (): boolean => !hasLeftLanding;

/** `Layout` calls this while it renders the first change of address. */
export const leaveLandingPage = (): void => {
  hasLeftLanding = true;
};
