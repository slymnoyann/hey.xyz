import { describe, expect, it } from "vitest";
import { HEY_TREASURY } from "@/data/constants";
import {
  resolveSocialPaymentPayoutAuthor,
  resolveSocialPaymentPayoutAuthorForPayer
} from "@/helpers/socialPaymentPostRule";

const ROOT = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const COMMENT_AUTHOR = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

describe("resolveSocialPaymentPayoutAuthor", () => {
  it("pays the thread root author when replying to a comment", () => {
    expect(
      resolveSocialPaymentPayoutAuthor({
        author: { address: COMMENT_AUTHOR },
        root: { author: { address: ROOT } }
      })
    ).toBe(ROOT);
  });

  it("pays the target author when the target is the root post", () => {
    expect(
      resolveSocialPaymentPayoutAuthor({
        author: { address: ROOT },
        root: null
      })
    ).toBe(ROOT);
  });

  it("falls back to target author when root author is missing", () => {
    expect(
      resolveSocialPaymentPayoutAuthor({
        author: { address: COMMENT_AUTHOR },
        root: { author: { address: null } }
      })
    ).toBe(COMMENT_AUTHOR);
  });

  it("returns null when no valid address exists", () => {
    expect(resolveSocialPaymentPayoutAuthor({})).toBeNull();
    expect(resolveSocialPaymentPayoutAuthor(null)).toBeNull();
  });
});

describe("resolveSocialPaymentPayoutAuthorForPayer", () => {
  it("sends self-interactions on own root to the treasury", () => {
    expect(
      resolveSocialPaymentPayoutAuthorForPayer(
        {
          author: { address: ROOT },
          root: null
        },
        ROOT
      )
    ).toBe(HEY_TREASURY);
  });

  it("still pays the root author when someone else interacts", () => {
    expect(
      resolveSocialPaymentPayoutAuthorForPayer(
        {
          author: { address: COMMENT_AUTHOR },
          root: { author: { address: ROOT } }
        },
        COMMENT_AUTHOR
      )
    ).toBe(ROOT);
  });
});
