import { describe, expect, it } from "vitest";
import { createTranslator } from "@/i18n/createTranslator";
import { loadLocaleMessages } from "@/i18n/localeRegistry";

describe("createTranslator", () => {
  it("falls back to English instead of painting the raw key", async () => {
    // English is a lazy chunk now; once it is loaded it backs any locale
    // whose own catalog is not (yet) available.
    await loadLocaleMessages("en");
    const translate = createTranslator("tr");

    expect(translate("navbar.home")).toBe("Home");
    expect(translate("navbar.home")).not.toBe("navbar.home");
  });

  it("uses the active catalog once it is loaded", async () => {
    await loadLocaleMessages("tr");
    const translate = createTranslator("tr");

    expect(translate("navbar.home")).not.toBe("navbar.home");
    expect(translate("navbar.home")).not.toBe("Home");
  });
});
