import { describe, expect, it } from "vitest";
import { createPageContent } from "@/i18n/locales/pages/pageContent";

describe("legal page bootstrap", () => {
  it("seeds the embedded locale so the first read is not the network pack", () => {
    const source = createPageContent<{ title: string }>({
      fallback: { title: "English" },
      id: "terms",
      loaders: {
        en: async () => ({ title: "English" })
      } as never,
      preferSyncFallback: true
    });

    source.seed("tr", { title: "Gömülü hükümler" });

    expect(source.isLoaded("tr")).toBe(true);
    expect(source.get("tr").title).toBe("Gömülü hükümler");
    expect(source.get("de").title).toBe("English");
    expect(source.preferSyncFallback).toBe(true);
  });
});
