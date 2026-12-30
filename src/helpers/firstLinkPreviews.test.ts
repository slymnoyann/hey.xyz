import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { firstLinkPreviewUrls } from "@/helpers/firstLinkPreviews";
import {
  linkUnfurlQueryKey,
  loadLinkUnfurls,
  unknownLinkUnfurls
} from "@/helpers/prefetchLinkUnfurls";

vi.mock("@/components/Shared/Post/LinkPreviewCard", () => ({
  default: () => null
}));

const fetchLinkUnfurl = vi.hoisted(() => vi.fn());

vi.mock("@/helpers/linkUnfurl", async (original) => ({
  ...(await original<typeof import("@/helpers/linkUnfurl")>()),
  fetchLinkUnfurl
}));

const post = (content: string) => ({
  __typename: "Post",
  metadata: { __typename: "TextOnlyMetadata", content }
});

describe("firstLinkPreviewUrls", () => {
  it("takes the links of the rows on the first screen only", () => {
    expect(
      firstLinkPreviewUrls([
        post("one https://example.com/1"),
        post("no link"),
        { primary: post("two https://example.com/2") },
        post("below the fold https://example.com/3")
      ])
    ).toEqual(["https://example.com/1", "https://example.com/2"]);
  });
});

describe("unknownLinkUnfurls", () => {
  it("names each link once, and none whose card is known", () => {
    const client = new QueryClient();
    client.setQueryData(linkUnfurlQueryKey("https://example.com/known"), {
      title: "Known"
    });

    expect(
      unknownLinkUnfurls(
        [
          "https://example.com/known",
          "https://example.com/new",
          "https://example.com/new",
          null
        ],
        client
      )
    ).toEqual(["https://example.com/new"]);
  });
});

describe("loadLinkUnfurls", () => {
  it("settles when the last one is there, failed ones included", async () => {
    const client = new QueryClient();
    fetchLinkUnfurl.mockImplementation(async (url: string) => {
      if (url.endsWith("broken")) {
        throw new Error("blocked");
      }

      return { title: "Loaded" };
    });

    const urls = ["https://example.com/ok", "https://example.com/broken"];
    await loadLinkUnfurls(urls, client);

    expect(unknownLinkUnfurls(urls, client)).toEqual([]);
  });
});
