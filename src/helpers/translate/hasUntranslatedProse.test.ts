import { describe, expect, test } from "vitest";
import { hasUntranslatedProse } from "@/helpers/translate/hasUntranslatedProse";

const SOURCE =
  "Can someone help me with link to track @hey revenue please.\n\nI need it asap";

describe("hasUntranslatedProse", () => {
  test("flags the post whose first paragraph was never translated", () => {
    expect(
      hasUntranslatedProse(
        "Can someone help me with link to track @hey revenue please.\n\nBir an önce lazım",
        SOURCE,
        "tr"
      )
    ).toBe(true);
  });

  test("accepts a fully translated post", () => {
    expect(
      hasUntranslatedProse(
        "@hey gelirini takip etmek için bir bağlantı var mı?\n\nBir an önce lazım",
        SOURCE,
        "tr"
      )
    ).toBe(false);
  });

  test("accepts a bilingual post that repeats the reader's language", () => {
    const bilingual = "Bugün hava çok güzel ve herkes dışarıda.";

    expect(
      hasUntranslatedProse(`${bilingual}\n\nBir an önce lazım`, bilingual, "tr")
    ).toBe(false);
  });

  test("ignores paragraphs too short to be prose", () => {
    expect(hasUntranslatedProse("gm\n\nBir an önce lazım", "gm", "tr")).toBe(
      false
    );
  });

  test("ignores a fenced code block that travels as written", () => {
    const source =
      "Here is the snippet you asked for.\n\n```\nconst translatePost = async (post) => {\n  return await translate(post);\n};\n```";

    expect(
      hasUntranslatedProse(
        "İstediğin kod parçası burada.\n\n```\nconst translatePost = async (post) => {\n  return await translate(post);\n};\n```",
        source,
        "tr"
      )
    ).toBe(false);
  });

  test("accepts a brand list the provider copies", () => {
    const probe = "The 13 stocks added by Securitize are:";
    const list = `• Flex $FLEX
• Salesforce $CRM
• The Walt Disney Company $DIS`;
    const source = `${probe}\n\n${list}`;
    const translated = `Securitize'ın eklediği 13 hisse senedi şunlar:\n\n${list}`;

    expect(hasUntranslatedProse(translated, source, "tr")).toBe(false);
  });

  test("still flags a bullet list of English sentences", () => {
    const probe = "Here is what happened:";
    const list = `• The company announced record profits this quarter
• Shares rose sharply after the open`;
    const source = `${probe}\n\n${list}`;
    const translated = `Olanlar şöyle:\n\n${list}`;

    expect(hasUntranslatedProse(translated, source, "tr")).toBe(true);
  });
});
