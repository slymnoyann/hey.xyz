import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  readRememberedLinkPreviewShape,
  readRememberedLinkUnfurl,
  rememberLinkUnfurl,
  resetLinkUnfurlMemoryForTests
} from "@/helpers/linkUnfurlMemory";

const store = new Map<string, string>();

beforeEach(() => {
  vi.useFakeTimers();
  store.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    removeItem: (key: string) => store.delete(key),
    setItem: (key: string, value: string) => store.set(key, value)
  });
  resetLinkUnfurlMemoryForTests();
});

afterEach(() => {
  resetLinkUnfurlMemoryForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("linkUnfurlMemory", () => {
  it("remembers a payload and the host's preview shape", () => {
    rememberLinkUnfurl("https://www.news.example/a", {
      description: "Body",
      thumbnail_url: "https://cdn.example/a.jpg",
      title: "Headline"
    });

    expect(
      readRememberedLinkUnfurl("https://www.news.example/a")?.payload
    ).toEqual({
      description: "Body",
      provider_name: null,
      thumbnail_url: "https://cdn.example/a.jpg",
      title: "Headline"
    });
    // Any page of the same site predicts a cover.
    expect(readRememberedLinkPreviewShape("https://news.example/other")).toBe(
      "rich"
    );
  });

  it("records a page without a cover as compact and stores no payload", () => {
    rememberLinkUnfurl("https://plain.example/x", { title: "Only a title" });
    rememberLinkUnfurl("https://empty.example/y", null);

    expect(readRememberedLinkPreviewShape("https://plain.example/z")).toBe(
      "compact"
    );
    expect(readRememberedLinkPreviewShape("https://empty.example/z")).toBe(
      "compact"
    );
    expect(readRememberedLinkUnfurl("https://empty.example/y")).toBeNull();
  });

  it("survives a reload through localStorage", () => {
    rememberLinkUnfurl("https://news.example/a", {
      thumbnail_url: "https://cdn.example/a.jpg",
      title: "Headline"
    });
    vi.runAllTimers();
    resetLinkUnfurlMemoryForTests();

    expect(
      readRememberedLinkUnfurl("https://news.example/a")?.payload.title
    ).toBe("Headline");
    expect(readRememberedLinkPreviewShape("https://news.example/b")).toBe(
      "rich"
    );
  });

  it("stops standing in for a preview after a week", () => {
    rememberLinkUnfurl("https://news.example/a", { title: "Headline" });
    vi.advanceTimersByTime(8 * 24 * 60 * 60 * 1000);

    expect(readRememberedLinkUnfurl("https://news.example/a")).toBeNull();
  });

  it("keeps the most recent payloads when full", () => {
    for (let index = 0; index < 160; index += 1) {
      rememberLinkUnfurl(`https://site${index}.example/`, {
        title: `Title ${index}`
      });
    }

    expect(readRememberedLinkUnfurl("https://site0.example/")).toBeNull();
    expect(readRememberedLinkUnfurl("https://site159.example/")).not.toBeNull();
  });
});
