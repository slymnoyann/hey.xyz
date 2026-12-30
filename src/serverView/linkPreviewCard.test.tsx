import { readFileSync } from "node:fs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import LinkPreviewCard from "@/components/Shared/Post/LinkPreviewCard";
import type { LinkUnfurlPayload } from "@/helpers/linkUnfurl";
import { linkUnfurlQueryKey } from "@/helpers/prefetchLinkUnfurls";
import { linkPreviewCardHtml } from "./linkPreviewCard";

vi.mock("@/hooks/useLocale", () => ({
  useLocale: () => ({ t: (key: string) => key })
}));

const URL = "https://app.example.org/a/b?x=1&y=2";
const CARD: LinkUnfurlPayload = {
  description: "Line one & more\nline <two>",
  provider_name: "Example",
  thumbnail_url: "https://cdn.example.org/og.png?a=1&b=2",
  title: `A "good" title`
};

/** Attributes and classes in one order; what only the live component has is dropped. */
const normalize = (html: string): string =>
  html.replace(/<(\w+)([^>]*?)\/?>/g, (_, tag: string, attributes: string) => {
    const list = [...attributes.matchAll(/([\w-]+)="([^"]*)"/g)]
      .map(([, name, value]) => [name.toLowerCase(), value] as const)
      .filter(
        ([name]) =>
          !["aria-label", "decoding", "fetchpriority", "loading"].includes(name)
      )
      .map(([name, value]) =>
        name === "class"
          ? `class=${[...new Set(value.split(" "))]
              .filter(
                (part) =>
                  !["opacity-0", "transition-opacity", "duration-200"].includes(
                    part
                  )
              )
              .filter((part) => part !== "ease-standard" || tag === "a")
              .sort()
              .join(" ")}`
          : `${name}=${value}`
      )
      .sort();

    return `<${tag} ${list.join("|")}>`;
  });

const react = (card: LinkUnfurlPayload): string => {
  const client = new QueryClient();
  client.setQueryData(linkUnfurlQueryKey(URL), card);

  return renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <LinkPreviewCard url={URL} />
    </QueryClientProvider>
  );
};

const layer = (card: LinkUnfurlPayload | null | undefined, url = URL) =>
  linkPreviewCardHtml(url, card, { hostname: "hey.xyz", priority: true });

describe("linkPreviewCardHtml", () => {
  it("draws the same card as React", () => {
    for (const card of [CARD, { ...CARD, description: null }]) {
      expect(normalize(layer(card) ?? "")).toBe(normalize(react(card)));
    }
  });

  it("leaves other kinds to React", () => {
    expect(layer(undefined)).toBeNull();
    expect(layer(null)).toBeNull();
    expect(layer({ ...CARD, thumbnail_url: null })).toBeNull();
    expect(layer({ ...CARD, title: "" })).toBeNull();
    expect(
      layer(CARD, "https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    ).toBeNull();
  });

  it("only uses classes the layer's stylesheet is told about", () => {
    const listed = new Set(
      [
        ...readFileSync(
          "script/serverView/linkPreviewCard.html",
          "utf8"
        ).matchAll(/class="([^"]*)"/g)
      ].flatMap(([, value]) => value.split(" "))
    );
    const used = [...(layer(CARD) ?? "").matchAll(/class="([^"]*)"/g)].flatMap(
      ([, value]) => value.split(" ")
    );

    expect(used.filter((part) => !listed.has(part))).toEqual([]);
  });
});
