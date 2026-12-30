interface ExternalLinkDisplayParts {
  hostname: string;
  pathQueryHash: string;
}

export const getExternalLinkDisplayParts = (
  raw: string
): ExternalLinkDisplayParts | null => {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  let href = trimmed;
  if (!href.includes("://")) {
    href = `https://${href}`;
  }
  try {
    const u = new URL(href);
    const hostname = u.hostname.replace(/^www\./i, "");
    const pathQueryHash = `${u.pathname}${u.search}${u.hash}`;
    return {
      hostname,
      pathQueryHash: pathQueryHash === "/" ? "" : pathQueryHash
    };
  } catch {
    return {
      hostname: trimmed.replace(/^(https?:\/\/)?(www\.)?/i, "").slice(0, 64),
      pathQueryHash: ""
    };
  }
};
