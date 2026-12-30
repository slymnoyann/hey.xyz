import { describe, expect, test } from "vitest";
import { isLensInputNotFoundError } from "@/helpers/isLensInputNotFoundError";

describe("isLensInputNotFoundError", () => {
  test("reads an unparseable lookup as not found", () => {
    expect(
      isLensInputNotFoundError({
        graphQLErrors: [
          { message: "Bad user input - Unknown post slug supplied: zzzz" }
        ]
      })
    ).toBe(true);
    expect(
      isLensInputNotFoundError({
        graphQLErrors: [
          {
            message:
              'Failed to parse "EvmAddress": Invalid Ethereum address (occurred while parsing "AccountRequest")'
          }
        ]
      })
    ).toBe(true);
    expect(
      isLensInputNotFoundError({
        message:
          'Failed to parse "String": the string length is 300, must be less than or equal to 254'
      })
    ).toBe(true);
  });

  test("keeps real failures retryable", () => {
    expect(isLensInputNotFoundError(undefined)).toBe(false);
    expect(isLensInputNotFoundError({ message: "Failed to fetch" })).toBe(
      false
    );
    expect(
      isLensInputNotFoundError({
        graphQLErrors: [{ message: "Server error - PgError db error" }]
      })
    ).toBe(false);
  });
});
