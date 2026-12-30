const UNTRANSLATED_KEY = /^[a-z]\w*(?:\.[a-z]\w*){2,}$/;

/** Browser tab title. Every page uses `{Page} · Hey`. */
export const formatDocumentTitle = (title: string): string => {
  // Before the language file is here `t()` answers with the key itself.
  if (UNTRANSLATED_KEY.test(title)) {
    return "Hey";
  }

  const trimmed = title.replace(/\s+/g, " ").trim();

  if (!trimmed) {
    return "Hey";
  }

  const withoutBrand = trimmed
    .replace(/\s*[•·|]\s*Hey\s*$/i, "")
    .replace(/\s+on Hey\s*$/i, "")
    .replace(/^Hey\s*[-–—]\s*/i, "")
    .trim();

  if (
    !withoutBrand ||
    /^hey$/i.test(withoutBrand) ||
    /decentralized social media/i.test(withoutBrand)
  ) {
    return "Home · Hey";
  }

  // A post by the @hey account already ends in "· Hey" (its author name), so
  // adding the brand again would read "… · Hey · Hey".
  if (/\s·\s*Hey$/i.test(withoutBrand)) {
    return withoutBrand;
  }

  return `${withoutBrand} · Hey`;
};
