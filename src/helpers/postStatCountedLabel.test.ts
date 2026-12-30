import { describe, expect, it } from "vitest";
import { getPostStatCountedLabel } from "@/helpers/postStatCountedLabel";

describe("getPostStatCountedLabel", () => {
  it("keeps the noun unmarked after a number in invariant locales", () => {
    expect(getPostStatCountedLabel("tr", "comment", 1)).toBe("Yorum");
    expect(getPostStatCountedLabel("tr", "comment", 13)).toBe("Yorum");
    expect(getPostStatCountedLabel("tr", "like", 29)).toBe("Beğeni");
    expect(getPostStatCountedLabel("tr", "tip", 2)).toBe("Bahşiş");
    expect(getPostStatCountedLabel("id", "comment", 13)).toBe("Komentar");
    expect(getPostStatCountedLabel("id", "quote", 1)).toBe("Kutipan");
    expect(getPostStatCountedLabel("ms", "collect", 13)).toBe("Koleksi");
    expect(getPostStatCountedLabel("vi", "like", 1)).toBe("Lượt thích");
    expect(getPostStatCountedLabel("vi", "like", 29)).toBe("Lượt thích");
    expect(getPostStatCountedLabel("ja", "comment", 13)).toBe("コメント");
    expect(getPostStatCountedLabel("zh", "like", 29)).toBe("点赞");
  });

  it("uses one vs other in English, German, Spanish, French, and Tamil", () => {
    expect(getPostStatCountedLabel("en", "comment", 1)).toBe("Comment");
    expect(getPostStatCountedLabel("en", "comment", 13)).toBe("Comments");
    expect(getPostStatCountedLabel("de", "comment", 1)).toBe("Kommentar");
    expect(getPostStatCountedLabel("de", "comment", 13)).toBe("Kommentare");
    expect(getPostStatCountedLabel("de", "like", 29)).toBe("Gefällt mir");
    expect(getPostStatCountedLabel("es", "comment", 1)).toBe("Comentario");
    expect(getPostStatCountedLabel("es", "comment", 13)).toBe("Comentarios");
    expect(getPostStatCountedLabel("fr", "comment", 1)).toBe("Commentaire");
    expect(getPostStatCountedLabel("fr", "comment", 13)).toBe("Commentaires");
    expect(getPostStatCountedLabel("ta", "comment", 1)).toBe("கருத்து");
    expect(getPostStatCountedLabel("ta", "comment", 13)).toBe("கருத்துகள்");
  });

  it("uses Slavic one / few / many for Russian and Ukrainian", () => {
    expect(getPostStatCountedLabel("ru", "comment", 1)).toBe("Комментарий");
    expect(getPostStatCountedLabel("ru", "comment", 2)).toBe("Комментария");
    expect(getPostStatCountedLabel("ru", "comment", 4)).toBe("Комментария");
    expect(getPostStatCountedLabel("ru", "comment", 5)).toBe("Комментариев");
    expect(getPostStatCountedLabel("ru", "comment", 11)).toBe("Комментариев");
    expect(getPostStatCountedLabel("ru", "comment", 21)).toBe("Комментарий");
    expect(getPostStatCountedLabel("ru", "comment", 22)).toBe("Комментария");
    expect(getPostStatCountedLabel("uk", "comment", 1)).toBe("Коментар");
    expect(getPostStatCountedLabel("uk", "comment", 3)).toBe("Коментарі");
    expect(getPostStatCountedLabel("uk", "comment", 5)).toBe("Коментарів");
    expect(getPostStatCountedLabel("uk", "comment", 11)).toBe("Коментарів");
  });
});
