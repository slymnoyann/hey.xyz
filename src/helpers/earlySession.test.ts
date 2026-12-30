import { addTypenameToDocument } from "@apollo/client/utilities";
import { print } from "graphql";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  accessTokenOwner,
  findEarlyTokenRefresh,
  isAccessTokenDue,
  isAccessTokenUsable,
  REFRESH_MUTATION,
  readEarlySession,
  startEarlyTokenRefresh
} from "@/helpers/earlySession";
import { RefreshDocument } from "@/indexer/generated";

const token = (minutesLeft: number, id = "a"): string =>
  `x.${btoa(
    JSON.stringify({
      act: { sub: "0xaccount" },
      exp: Date.now() / 1000 + minutesLeft * 60,
      id,
      sub: "0xowner"
    })
  )}.x`;

const NEW_TOKENS = {
  accessToken: token(10, "new"),
  idToken: null,
  refreshToken: "refresh-2"
};

describe("the session before the app loads", () => {
  const fetchMock = vi.fn();
  let stored: string | null = null;

  const signedIn = (accessToken: string): void => {
    stored = JSON.stringify({
      state: { accessToken, idToken: null, refreshToken: "refresh-1" },
      version: 0
    });
  };

  beforeEach(() => {
    stored = null;
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () =>
      Response.json({
        data: { refresh: { __typename: "AuthenticationTokens", ...NEW_TOKENS } }
      })
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the mutation the app would send", () => {
    const flat = (text: string) => text.replace(/\s+/g, " ").trim();

    expect(flat(REFRESH_MUTATION)).toBe(
      flat(print(addTypenameToDocument(RefreshDocument)))
    );
  });

  it("renews an expired token once and keeps the answer", async () => {
    signedIn(token(-3));
    startEarlyTokenRefresh();
    startEarlyTokenRefresh();

    await expect(readEarlySession()).resolves.toEqual({
      accessToken: NEW_TOKENS.accessToken
    });
    await expect(findEarlyTokenRefresh("refresh-1")).resolves.toEqual(
      NEW_TOKENS
    );
    // The app asks by the token it holds; a later renewal is its own.
    expect(findEarlyTokenRefresh("refresh-2")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(stored ?? "")).toEqual({ state: NEW_TOKENS, version: 0 });
  });

  it("does not wait for the renewal of a token that still works", async () => {
    const accessToken = token(4);
    signedIn(accessToken);
    fetchMock.mockImplementation(() => new Promise(() => {}));
    startEarlyTokenRefresh();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    await expect(readEarlySession()).resolves.toEqual({ accessToken });
  });

  it("leaves a fresh token and a guest alone", async () => {
    signedIn(token(9));
    startEarlyTokenRefresh();
    stored = null;
    startEarlyTokenRefresh();

    expect(fetchMock).not.toHaveBeenCalled();
    await expect(readEarlySession()).resolves.toEqual({ accessToken: null });
  });

  it("does not bring back a session that ended meanwhile", async () => {
    signedIn(token(-3));
    startEarlyTokenRefresh();
    stored = JSON.stringify({ state: { refreshToken: null } });
    await findEarlyTokenRefresh("refresh-1");

    expect(JSON.parse(stored ?? "")).toEqual({ state: { refreshToken: null } });
  });

  it("has no session when the renewal is refused", async () => {
    signedIn(token(-3));
    fetchMock.mockImplementation(async () =>
      Response.json({ data: { refresh: { __typename: "ForbiddenError" } } })
    );
    startEarlyTokenRefresh();

    await expect(readEarlySession()).resolves.toBeNull();
  });

  it("tells use from renewal, and one sign-in from another", () => {
    expect(isAccessTokenUsable(token(3))).toBe(true);
    expect(isAccessTokenUsable(token(1))).toBe(false);
    expect(isAccessTokenUsable(null)).toBe(false);
    expect(isAccessTokenDue(token(4))).toBe(true);
    expect(isAccessTokenDue(token(6))).toBe(false);
    expect(accessTokenOwner(token(1))).toBe(accessTokenOwner(token(9, "b")));
    expect(accessTokenOwner(null)).toBeNull();
  });
});
