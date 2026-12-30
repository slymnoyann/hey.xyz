import { describe, expect, it } from "vitest";
import titleFromUrlSlug from "@/helpers/titleFromUrlSlug";

describe("titleFromUrlSlug", () => {
  it("turns a headline slug into a sentence", () => {
    expect(
      titleFromUrlSlug(
        "/ai/2026/12/gemini-notebook-upgrade-promises-93-fewer-hallucinations/?utm_source=hey.xyz"
      )
    ).toBe("Gemini notebook upgrade promises 93 fewer hallucinations");
    expect(titleFromUrlSlug("/news/istanbul_bogazinda-yeni-kopru.html")).toBe(
      "Istanbul bogazinda yeni kopru"
    );
  });

  it("leaves ids, hashes and single words alone", () => {
    expect(titleFromUrlSlug("/watch?v=dQw4w9WgXcQ")).toBe("");
    expect(titleFromUrlSlug("/posts/a1b2c3d4e5f6")).toBe("");
    expect(titleFromUrlSlug("/status/1234567890123")).toBe("");
    expect(titleFromUrlSlug("/about")).toBe("");
    expect(titleFromUrlSlug("/p/9f8e7d6c5b4a-launch-notes-today")).toBe("");
    expect(titleFromUrlSlug("/")).toBe("");
  });
});
