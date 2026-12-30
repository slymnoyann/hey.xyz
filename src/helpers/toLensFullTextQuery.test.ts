import { describe, expect, test } from "vitest";
import {
  buildSearchPostsRequest,
  toLensFullTextQuery
} from "@/helpers/prefetchSearchPostsQuery";

describe("toLensFullTextQuery", () => {
  test("drops the tsquery operators Lens passes to Postgres as written", () => {
    expect(toLensFullTextQuery("$<b>")).toBe("$ b");
    expect(toLensFullTextQuery("a & b | c")).toBe("a b c");
    expect(toLensFullTextQuery("abc)")).toBe("abc");
    expect(toLensFullTextQuery("foo:*")).toBe("foo");
  });

  test("keeps ordinary search text", () => {
    expect(toLensFullTextQuery("$AAPL earnings")).toBe("$AAPL earnings");
    expect(toLensFullTextQuery("don't panic")).toBe("don't panic");
  });

  test("an operator-only query sends no request", () => {
    expect(buildSearchPostsRequest("!!!")).toBeNull();
    expect(buildSearchPostsRequest("((( ")).toBeNull();
  });
});
