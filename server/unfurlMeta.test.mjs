import { describe, expect, it } from "vitest";
import {
  unfurlBodyLooksLikeChallenge,
  unfurlChallengeSignature,
  unfurlHttpFailureReason
} from "./unfurlMeta.mjs";

describe("unfurlHttpFailureReason", () => {
  it("names the status that made the fetch fail", () => {
    expect(unfurlHttpFailureReason(403)).toBe("http-403");
    expect(unfurlHttpFailureReason(429)).toBe("http-429");
    expect(unfurlHttpFailureReason(503)).toBe("http-5xx");
    expect(unfurlHttpFailureReason(418)).toBe("http-418");
  });
});

describe("unfurlChallengeSignature", () => {
  it("returns the matched bot-wall marker", () => {
    expect(
      unfurlChallengeSignature(
        "<html><head><title>Just a moment...</title></head></html>"
      )
    ).toBe("just a moment");
    expect(
      unfurlChallengeSignature(
        "<html><head><title>Vercel Security Checkpoint</title></head></html>"
      )
    ).toBe("vercel security checkpoint");
    expect(unfurlChallengeSignature("<html><body>ok</body></html>")).toBeNull();
  });

  it("keeps the boolean helper in sync", () => {
    expect(unfurlBodyLooksLikeChallenge("cf-chl-bypass")).toBe(true);
    expect(unfurlBodyLooksLikeChallenge("plain page")).toBe(false);
  });
});
