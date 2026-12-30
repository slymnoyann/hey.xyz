import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import NotificationSentence from "@/components/Notification/NotificationSentence";
import en from "@/i18n/locales/en";
import ja from "@/i18n/locales/ja";
import tr from "@/i18n/locales/tr";
import type { AccountLike } from "@/types/lensFragments";

const MESSAGES = { en, ja, tr };
const reader = vi.hoisted(() => ({ locale: "en" as "en" | "ja" | "tr" }));

vi.mock("@/hooks/useLocale", () => ({
  useLocale: () => ({
    locale: reader.locale,
    t: (key: string) =>
      key
        .split(".")
        .reduce<unknown>(
          (at, part) => (at as Record<string, unknown>)[part],
          MESSAGES[reader.locale]
        )
  })
}));

vi.mock("@/components/Notification/Account", () => ({
  NotificationAccountName: ({ account }: { account: AccountLike }) => (
    <b>{account.metadata?.name}</b>
  )
}));

const read = (locale: typeof reader.locale, ...names: string[]): string => {
  reader.locale = locale;

  return renderToStaticMarkup(
    <NotificationSentence
      accounts={
        names.map((name) => ({
          address: name,
          metadata: { name }
        })) as AccountLike[]
      }
      many="notifications.likedYourMany"
      one="notifications.likedYour"
    />
  ).replace(/<[^>]+>/g, "");
};

describe("NotificationSentence", () => {
  it("says who did it, alone, in a pair and in a crowd", () => {
    expect(read("en", "Ada")).toBe("Ada liked your post");
    expect(read("en", "Ada", "Bo")).toBe("Ada and Bo liked your post");
    expect(read("en", "Ada", "Bo", "Cy", "Di")).toBe(
      "Ada and 3 others liked your post"
    );
  });

  it("is one sentence in other languages as well", () => {
    expect(read("tr", "Ada")).toBe("Ada gönderini beğendi");
    expect(read("tr", "Ada", "Bo")).toBe("Ada ve Bo gönderini beğendi");
    expect(read("tr", "Ada", "Bo", "Cy")).toBe(
      "Ada ve 2 kişi daha gönderini beğendi"
    );
    expect(read("ja", "Ada")).toBe("Adaさんがあなたの投稿にいいねしました");
    expect(read("ja", "Ada", "Bo")).toBe(
      "AdaさんとBoさんがあなたの投稿にいいねしました"
    );
  });

  it("has nothing to say about nobody", () => {
    expect(read("en")).toBe("");
  });
});
