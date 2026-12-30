import { afterEach, describe, expect, it, vi } from "vitest";
import {
  readServerResponses,
  takeServerResponse
} from "@/helpers/serverResponses";

const seed = (ageMs: number) =>
  vi.stubGlobal("window", {
    __HEY_SV_SEED__: {
      r: {
        at: Date.now() - ageMs,
        q: [{ d: { a: 1 }, o: "Posts", r: { filter: { x: 1, y: [2] }, n: 1 } }]
      }
    }
  });
const request = { filter: { x: 1, y: [2] }, n: 1 };

describe("server responses", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("answers the same request once, whatever its key order", () => {
    seed(1000);
    expect(takeServerResponse("Posts", { n: 2 })).toBeNull();
    expect(takeServerResponse("Other", request)).toBeNull();
    expect(takeServerResponse("Posts", request)).toEqual({ a: 1 });
    expect(takeServerResponse("Posts", request)).toBeNull();
  });

  it("paints an older answer but lets the page ask again", () => {
    seed(10 * 60_000);
    expect(readServerResponses()).toHaveLength(1);
    expect(takeServerResponse("Posts", request)).toBeNull();
  });

  it("drops an answer older than any stored document", () => {
    seed(2 * 60 * 60_000);
    expect(readServerResponses()).toHaveLength(0);
  });
});
