import { ApolloLink, execute, gql, Observable } from "@apollo/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import authLink from "@/helpers/authLink";

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  tokens: { accessToken: "", refreshToken: "refresh-1" }
}));

vi.mock("@/store/persisted/useAuthStore", () => ({
  hydrateAuthTokens: () => mocks.tokens,
  signIn: vi.fn(),
  signOut: vi.fn()
}));
vi.mock("@/helpers/endHeySession", () => ({ endHeySession: vi.fn() }));
vi.mock("@/indexer/apollo/client", () => ({
  default: { mutate: mocks.refresh }
}));

const token = (minutesLeft: number): string =>
  `x.${btoa(JSON.stringify({ exp: Date.now() / 1000 + minutesLeft * 60 }))}.x`;

/** The token the request left with. */
const send = (): Promise<string> =>
  new Promise((resolve, reject) => {
    execute(
      ApolloLink.from([
        authLink,
        new ApolloLink((operation) => {
          resolve(operation.getContext().headers["X-Access-Token"]);
          return Observable.of({ data: {} });
        })
      ]),
      {
        query: gql`
          query Me {
            me {
              id
            }
          }
        `
      }
    ).subscribe({ error: reject });
  });

describe("authLink", () => {
  beforeEach(() => {
    mocks.refresh.mockReset();
    mocks.refresh.mockImplementation(async () => ({
      data: {
        refresh: {
          __typename: "AuthenticationTokens",
          accessToken: "renewed",
          idToken: null,
          refreshToken: "refresh-2"
        }
      }
    }));
  });

  it("sends a request with a fresh token and renews nothing", async () => {
    mocks.tokens.accessToken = token(9);

    await expect(send()).resolves.toBe(mocks.tokens.accessToken);
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("renews a token that runs out soon behind the request", async () => {
    mocks.tokens.accessToken = token(4);
    mocks.refresh.mockImplementation(() => new Promise(() => {}));

    await expect(send()).resolves.toBe(mocks.tokens.accessToken);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });
});

describe("authLink with an expired token", () => {
  it("waits for a new one", async () => {
    vi.resetModules();
    mocks.tokens.accessToken = token(-1);
    mocks.refresh.mockImplementation(async () => ({
      data: {
        refresh: {
          __typename: "AuthenticationTokens",
          accessToken: "renewed",
          idToken: null,
          refreshToken: "refresh-2"
        }
      }
    }));
    const { default: freshLink } = await import("@/helpers/authLink");
    const sent = new Promise((resolve) => {
      execute(
        ApolloLink.from([
          freshLink,
          new ApolloLink((operation) => {
            resolve(operation.getContext().headers["X-Access-Token"]);
            return Observable.of({ data: {} });
          })
        ]),
        {
          query: gql`
            query Me {
              me {
                id
              }
            }
          `
        }
      ).subscribe({});
    });

    await expect(sent).resolves.toBe("renewed");
  });
});
