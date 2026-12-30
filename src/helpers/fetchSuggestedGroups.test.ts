import type { ApolloClient } from "@apollo/client";
import { describe, expect, it, vi } from "vitest";
import { fetchSuggestedGroups } from "@/helpers/fetchSuggestedGroups";

const createClient = (query: ApolloClient<unknown>["query"]) =>
  ({ query }) as unknown as ApolloClient<unknown>;

describe("fetchSuggestedGroups", () => {
  it("returns an empty list without querying", async () => {
    const query = vi.fn();

    await expect(
      fetchSuggestedGroups(createClient(query), [])
    ).resolves.toEqual([]);
    expect(query).not.toHaveBeenCalled();
  });

  it("keeps the catalog order and leaves out communities that are gone", async () => {
    const query = vi.fn(async ({ variables }) => ({
      data: Object.fromEntries(
        Object.entries(variables as Record<string, { group: string }>).map(
          ([name, { group }]) => [
            name,
            group === "0xGONE" ? null : { address: group.toLowerCase() }
          ]
        )
      )
    }));

    const groups = await fetchSuggestedGroups(createClient(query as never), [
      "0xAAA",
      "0xGONE",
      "0xCCC"
    ]);

    expect(groups.map((group) => group.address)).toEqual(["0xaaa", "0xccc"]);
    expect(query).toHaveBeenCalledTimes(1);
  });
});
