import { describe, expect, it } from "vitest";
import { sortSuggestedGroupsByMembership } from "@/helpers/sortSuggestedGroupsByMembership";

const item = (id: string, isMember: boolean | null) => ({
  group: isMember === null ? null : { operations: { isMember } },
  id
});

describe("sortSuggestedGroupsByMembership", () => {
  it("keeps catalog order when no group is joined", () => {
    const items = [
      item("crypto", false),
      item("news", false),
      item("ai", false)
    ];

    expect(
      sortSuggestedGroupsByMembership(items).map((entry) => entry.id)
    ).toEqual(["crypto", "news", "ai"]);
  });

  it("keeps catalog order when every group is joined", () => {
    const items = [item("crypto", true), item("news", true), item("ai", true)];

    expect(
      sortSuggestedGroupsByMembership(items).map((entry) => entry.id)
    ).toEqual(["crypto", "news", "ai"]);
  });

  it("puts unjoined groups first while keeping catalog order in each group", () => {
    const items = [
      item("crypto", true),
      item("news", false),
      item("ai", true),
      item("photo", false)
    ];

    expect(
      sortSuggestedGroupsByMembership(items).map((entry) => entry.id)
    ).toEqual(["news", "photo", "crypto", "ai"]);
  });
});
