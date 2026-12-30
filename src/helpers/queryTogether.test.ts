import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable
} from "@apollo/client";
import { print } from "graphql";
import { beforeEach, describe, expect, it } from "vitest";
import { queryTogether } from "@/helpers/queryTogether";
import { GroupStatsDocument } from "@/indexer/generated";

interface Stats {
  __typename?: string;
  totalMembers: number;
}

const sent: { text: string; variables: Record<string, unknown> }[] = [];

/** Answers each field with the number in its address; `x` fails. */
const createClient = () =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(({ query, variables }) => {
      sent.push({ text: print(query), variables });
      const requests = Object.entries(
        variables as Record<string, { group: string }>
      );

      return requests.some(([, { group }]) => group === "offline")
        ? new Observable((observer) => observer.error(new Error("offline")))
        : Observable.of({
            data: Object.fromEntries(
              requests.map(([name, { group }]) => [
                name === "request" ? "groupStats" : name,
                group === "x"
                  ? null
                  : {
                      __typename: "GroupStatsResponse",
                      totalMembers: Number(group)
                    }
              ])
            )
          });
    })
  });

const ask = (client: ApolloClient<unknown>, groups: string[]) =>
  queryTogether<Stats>(
    client,
    GroupStatsDocument,
    groups.map((group) => ({ group }))
  ).then((answers) => answers.map((answer) => answer?.totalMembers ?? null));

describe("queryTogether", () => {
  beforeEach(() => {
    sent.length = 0;
  });

  it("asks ten at a time, the most Lens takes, and keeps the order", async () => {
    const groups = Array.from({ length: 23 }, (_, index) => String(index));

    await expect(ask(createClient(), groups)).resolves.toEqual(
      groups.map(Number)
    );
    expect(sent.map(({ text }) => text.match(/groupStats\(/g)?.length)).toEqual(
      [10, 10, 3]
    );
    expect(sent[0]?.text.match(/fragment /g)?.length ?? 0).toBeLessThan(2);
  });

  it("leaves the answers where the single query finds them", async () => {
    const client = createClient();
    await ask(client, ["7", "8"]);

    const { data } = await client.query({
      query: GroupStatsDocument,
      variables: { request: { group: "8" } }
    });

    expect(data.groupStats.totalMembers).toBe(8);
    expect(sent).toHaveLength(1);
  });

  it("answers null for what failed and keeps the rest", async () => {
    const groups = [...Array(10).keys()].map(String);

    await expect(ask(createClient(), ["1", "x", "3"])).resolves.toEqual([
      1,
      null,
      3
    ]);
    await expect(ask(createClient(), [...groups, "offline"])).resolves.toEqual([
      ...groups.map(Number),
      null
    ]);
  });
});
