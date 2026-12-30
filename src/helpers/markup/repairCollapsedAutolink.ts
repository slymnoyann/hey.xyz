/**
 * A sentence period glued to the next domain (`soon.lens.xyz`) and then broken
 * across a line is saved as `[soon.\nlens.xyz/bridge](soon.lens.xyz/bridge)`.
 * The light reader splits on newlines, so the brackets show up as text.
 * Put the words back and keep only the domain the author typed.
 */
const COLLAPSED_MARKDOWN_LINK = /\[([^[\]]+)\]\(([^)\s]+)\)/g;
const BARE_DOMAIN = /^(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?$/i;

const bareHref = (href: string): string => href.replace(/^https?:\/\//i, "");

export const repairCollapsedAutolink = (content: string): string =>
  content.replace(
    COLLAPSED_MARKDOWN_LINK,
    (whole, label: string, href: string) => {
      if (!/\s/.test(label)) {
        return whole;
      }

      const collapsed = label.replace(/\s+/g, "");

      if (collapsed !== href && collapsed !== bareHref(href)) {
        return whole;
      }

      const parts = label.split(/(\s+)/);
      let domainIndex = -1;

      for (let index = parts.length - 1; index >= 0; index -= 1) {
        if (BARE_DOMAIN.test(parts[index] ?? "")) {
          domainIndex = index;
          break;
        }
      }

      if (domainIndex === -1) {
        return label;
      }

      const domain = parts[domainIndex] ?? "";
      parts[domainIndex] = domain.startsWith("http")
        ? domain
        : `https://${domain}`;

      return parts.join("");
    }
  );
