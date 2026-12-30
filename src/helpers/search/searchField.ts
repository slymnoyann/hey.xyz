let field: HTMLInputElement | null = null;

/** The search page names its field while it is open. */
export const registerSearchField = (input: HTMLInputElement): (() => void) => {
  field = input;

  return () => {
    if (field === input) {
      field = null;
    }
  };
};

/**
 * Puts the caret in it. To be called from the tap itself: a phone brings its
 * keyboard up for nothing else.
 */
export const focusSearchField = (): void => {
  field?.focus();
};
