import type { ApolloClient } from "@apollo/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountFeedType } from "@/data/enums";
import hiddenProfilePages from "@/data/hiddenProfilePages.json";
import { buildAccountFeedPostsRequest } from "@/helpers/buildAccountFeedPostsRequest";
import { feedPostsDocument } from "@/helpers/feedQueryDocuments";
import {
  isLandingFeedFresh,
  prefetchLandingQueries
} from "@/helpers/navigation/prefetchLandingQueries";
import { allNotificationsRequest } from "@/helpers/notifications/notificationIndicatorRequest";
import {
  AccountDocument,
  GroupDocument,
  NotificationsDocument,
  PostDocument
} from "@/indexer/generated";

const ADDRESS = "0x1111111111111111111111111111111111111111";

const isServerViewOnScreenMock = vi.fn(() => false);
const readProfileBootstrapMock = vi.fn();
const readGroupBootstrapMock = vi.fn();
const prefetchPinnedProfilePostMock = vi.fn();

vi.mock("@/helpers/prefetchPinnedProfilePost", () => ({
  prefetchPinnedProfilePost: (_client: unknown, address: string) =>
    prefetchPinnedProfilePostMock(address)
}));

vi.mock("@/helpers/serverViewLayer", () => ({
  isServerViewOnScreen: () => isServerViewOnScreenMock()
}));

vi.mock("@/helpers/readProfileBootstrap", () => ({
  readProfileBootstrap: (route: unknown) => readProfileBootstrapMock(route)
}));

vi.mock("@/helpers/readGroupBootstrap", () => ({
  readGroupBootstrap: () => readGroupBootstrapMock()
}));

const landOn = (pathname: string, hasSession = false) => {
  const query = vi.fn(async (_options: unknown) => ({ data: {} }));
  prefetchLandingQueries(
    { query } as unknown as ApolloClient<object>,
    pathname,
    hasSession
  );

  return query.mock.calls.map(([options]) => {
    const { query: document, variables } = options as {
      query: unknown;
      variables: unknown;
    };

    return { document, variables };
  });
};

describe("prefetchLandingQueries", () => {
  beforeEach(() => {
    isServerViewOnScreenMock.mockReturnValue(false);
    readProfileBootstrapMock.mockReturnValue(null);
    readGroupBootstrapMock.mockReturnValue(null);
  });

  it("asks for a post by its slug", () => {
    expect(landOn("/posts/abc123")).toEqual([
      { document: PostDocument, variables: { request: { post: "abc123" } } }
    ]);
  });

  it("asks for a profile and, once the document names its address, its posts", async () => {
    const account = {
      document: AccountDocument,
      variables: { request: { username: { localName: "ada" } } }
    };

    expect(landOn("/u/ada")).toEqual([account]);
    expect(isLandingFeedFresh(ADDRESS)).toBe(false);

    readProfileBootstrapMock.mockReturnValue({ address: ADDRESS });
    expect(landOn("/u/ada")).toEqual([
      account,
      {
        document: feedPostsDocument,
        variables: {
          request: buildAccountFeedPostsRequest(ADDRESS, AccountFeedType.Feed)
        }
      }
    ]);
    // The list must not take these posts for an earlier visit's.
    expect(isLandingFeedFresh(ADDRESS)).toBe(true);
    expect(
      isLandingFeedFresh("0x2222222222222222222222222222222222222222")
    ).toBe(false);
    // The list waits for the pinned post.
    await vi.waitFor(() =>
      expect(prefetchPinnedProfilePostMock).toHaveBeenCalledWith(ADDRESS)
    );
  });

  it("asks for the pinned post beside the list when the document names it", () => {
    readProfileBootstrapMock.mockReturnValue({
      address: ADDRESS,
      pinnedPostId: "42"
    });

    expect(landOn("/u/ada")).toContainEqual({
      document: PostDocument,
      variables: { request: { post: "42" } }
    });
  });

  it("never asks for a hidden profile", () => {
    const [hidden] = hiddenProfilePages.hiddenProfileHandles;
    readProfileBootstrapMock.mockReturnValue({ address: ADDRESS });

    expect(hidden).toBeTruthy();
    expect(landOn(`/u/${hidden}`)).toEqual([]);
  });

  it("asks for a community by the address the document names", () => {
    expect(landOn("/g/hey")).toEqual([]);

    readGroupBootstrapMock.mockReturnValue({ address: ADDRESS });
    expect(landOn("/g/hey")).toEqual([
      { document: GroupDocument, variables: { request: { group: ADDRESS } } }
    ]);
  });

  it("stays quiet when the answers came with the document", () => {
    isServerViewOnScreenMock.mockReturnValue(true);

    expect(landOn("/posts/abc123")).toEqual([]);
    expect(landOn("/u/ada")).toEqual([]);
  });

  it("asks for a member's own lists, and never for a guest", () => {
    expect(landOn("/notifications", true)).toEqual([
      {
        document: NotificationsDocument,
        variables: { request: allNotificationsRequest }
      }
    ]);
    expect(landOn("/bookmarks", true)).toHaveLength(1);
    expect(landOn("/notifications")).toEqual([]);
    expect(landOn("/bookmarks")).toEqual([]);
  });

  it("stays quiet on other pages", () => {
    expect(landOn("/")).toEqual([]);
    expect(landOn("/settings/account")).toEqual([]);
    expect(landOn("/u/ada/followers")).toEqual([]);
  });
});
