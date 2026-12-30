/**
 * Lens answers a lookup it cannot even parse with a GraphQL error, not a null:
 * an unknown post slug ("Bad user input - Unknown post slug supplied: zzzz"),
 * an address that is not an address, or a username past the 254-character
 * limit ("Failed to parse …"). Those say the thing does not exist. Showing them
 * as a load failure printed the raw API message next to a retry button that
 * could never succeed (and the profile route rendered it as a 500).
 */
const LENS_INPUT_ERROR = /^(?:bad user input|failed to parse)\b/i;

interface LensLookupError {
  graphQLErrors?: ReadonlyArray<{ message?: string }>;
  message?: string;
}

export const isLensInputNotFoundError = (
  error: LensLookupError | null | undefined
): boolean => {
  if (!error) {
    return false;
  }

  const messages = error.graphQLErrors?.length
    ? error.graphQLErrors.map((entry) => entry.message ?? "")
    : [error.message ?? ""];

  return messages.some((message) => LENS_INPUT_ERROR.test(message.trim()));
};
