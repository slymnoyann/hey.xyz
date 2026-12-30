import type { ApolloClient } from "@apollo/client";
import { describe, expect, it } from "vitest";
import { fetchConnectPinnedAccounts } from "@/helpers/fetchConnectPinnedAccounts";
import type { AccountFragment } from "@/indexer/generated";

const makeAccount = (address: string): AccountFragment =>
  ({
    address,
    metadata: { name: address },
    owner: address,
    username: { localName: address }
  }) as unknown as AccountFragment;

interface QueryCall {
  request: unknown;
  variables: { request: { username: { localName: string } } };
}

const stubClient = (
  resolve: (localName: string) => AccountFragment | null | Error
) => {
  const calls: QueryCall[] = [];
  const client = {
    query: async (options: QueryCall) => {
      calls.push(options);
      const localName = options.variables.request.username.localName;
      const result = resolve(localName);

      if (result instanceof Error) {
        throw result;
      }

      return { data: { account: result } };
    }
  } as unknown as ApolloClient<object>;

  return { calls, client };
};

const requestedHandles = (calls: QueryCall[]): string[] =>
  calls.map((call) => call.variables.request.username.localName);

describe("fetchConnectPinnedAccounts", () => {
  it("resolves the pinned handles in the order the page shows them", async () => {
    const { calls, client } = stubClient((localName) =>
      makeAccount(`0x${localName}`)
    );

    const accounts = await fetchConnectPinnedAccounts(client);

    expect(requestedHandles(calls)).toEqual(["hey", "heynews", "namyleusa"]);
    expect(accounts.map((account) => account.address)).toEqual([
      "0xhey",
      "0xheynews",
      "0xnamyleusa"
    ]);
  });

  it("skips a handle that does not resolve instead of dropping the block", async () => {
    const { client } = stubClient((localName) =>
      localName === "heynews" ? null : makeAccount(`0x${localName}`)
    );

    const accounts = await fetchConnectPinnedAccounts(client);

    expect(accounts.map((account) => account.address)).toEqual([
      "0xhey",
      "0xnamyleusa"
    ]);
  });

  it("survives a failing lookup for one handle", async () => {
    const { client } = stubClient((localName) =>
      localName === "hey"
        ? new Error("indexer down")
        : makeAccount(`0x${localName}`)
    );

    const accounts = await fetchConnectPinnedAccounts(client);

    expect(accounts.map((account) => account.address)).toEqual([
      "0xheynews",
      "0xnamyleusa"
    ]);
  });

  it("keeps one row when two handles resolve to the same account", async () => {
    const { client } = stubClient((localName) =>
      makeAccount(localName === "hey" ? "0xsame" : "0xother")
    );

    const accounts = await fetchConnectPinnedAccounts(client);

    // `heynews` and `namyleusa` share an address here, so only the first of the
    // two keeps a row and the block cannot render the same profile twice.
    expect(accounts.map((account) => account.address)).toEqual([
      "0xsame",
      "0xother"
    ]);
  });
});
