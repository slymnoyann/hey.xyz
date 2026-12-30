import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NotificationWordsRow from "@/components/Notification/NotificationWordsRow";
import en from "@/i18n/locales/en";
import type { NotificationPostFragment } from "@/indexer/generated";

const recordView = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/useRecordPostViewInViewport", () => ({
  default: recordView
}));

vi.mock("@/hooks/useLocale", () => ({
  useLocale: () => ({
    locale: "en",
    t: (key: string) =>
      key
        .split(".")
        .reduce<unknown>(
          (at, part) => (at as Record<string, unknown>)[part],
          en
        )
  })
}));

vi.mock("@/components/Notification/Account", () => ({
  NotificationAccountAvatar: () => <i>face</i>,
  NotificationAccountName: () => <b>Ada</b>
}));

vi.mock("@/components/Post/PostTranslatedMarkup", () => ({
  default: ({ content }: { content: string }) => <q>{content}</q>
}));

const PICTURE = {
  __typename: "MediaImage",
  item: "https://ik.imagekit.io/lens/tr:w-100/picture.png"
};

const read = (post: {
  content?: string;
  image?: unknown;
  isDeleted?: boolean;
}) =>
  renderToStaticMarkup(
    <NotificationWordsRow
      one="notifications.commentedOnPost"
      post={
        {
          author: { address: "0x1" },
          id: "1",
          isDeleted: post.isDeleted ?? false,
          mentions: [],
          metadata: {
            __typename: post.image ? "ImageMetadata" : "TextOnlyMetadata",
            attachments: [],
            content: post.content ?? "",
            image: post.image
          }
        } as unknown as NotificationPostFragment
      }
      timestamp={null}
    />
  );

const isCountedAsSeen = (): boolean => recordView.mock.lastCall?.[3];

describe("NotificationWordsRow", () => {
  beforeEach(() => recordView.mockClear());

  it("shows the words, and their picture small beside them", () => {
    const html = read({ content: "Look at this", image: PICTURE });

    expect(html).toContain("<q>Look at this</q>");
    expect(html).toContain("tr:w-168,h-168");
    expect(html.indexOf("tr:w-168")).toBeGreaterThan(html.indexOf("<q>"));
    expect(isCountedAsSeen()).toBe(true);
  });

  it("shows a picture sent alone large, once", () => {
    const html = read({ image: PICTURE });

    expect(html).toContain("tr:w-432,h-432");
    expect(html).not.toContain("tr:w-168");
    expect(isCountedAsSeen()).toBe(true);
  });

  it("says so when the post is gone, and counts no view", () => {
    const html = read({ content: "Gone", image: PICTURE, isDeleted: true });

    expect(html).toContain(en.notifications.postDeleted);
    expect(html).not.toContain("Gone</q>");
    expect(html).not.toContain("picture.png");
    expect(isCountedAsSeen()).toBe(false);
  });
});
