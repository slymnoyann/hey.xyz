import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import {
  HEY_POST_STATS_REQUEST,
  HEY_POST_STATS_REQUEST_GQL,
  HEY_POST_STATS_REQUEST_INTENDED,
  HEY_POST_STATS_REQUEST_INTENDED_GQL
} from "@/helpers/postStatsRequest";

describe("postStatsRequest", () => {
  it("excludes moderator-flagged content in the first-query request", () => {
    expect(HEY_POST_STATS_REQUEST).toEqual({
      includeModeratorFlagged: false
    });
    expect(HEY_POST_STATS_REQUEST_GQL).toContain(
      "includeModeratorFlagged: false"
    );
  });

  it("documents intended Hey-visible filters for upstream wiring", () => {
    expect(HEY_POST_STATS_REQUEST_INTENDED.apps).toEqual([HEY_APP]);
    expect(HEY_POST_STATS_REQUEST_INTENDED.visibilityFilter).toBe("VISIBLE");
    expect(HEY_POST_STATS_REQUEST_INTENDED_GQL).toContain(HEY_APP);
    expect(HEY_POST_STATS_REQUEST_INTENDED_GQL).toContain(
      "visibilityFilter: VISIBLE"
    );
  });
});
