const hasUrlScheme = (value: string): boolean =>
  /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value);

export const sanitizeHttpUrl = (raw: string): string | null => {
  const trimmed = raw.trim();

  if (!trimmed) {
    return null;
  }

  const candidate = hasUrlScheme(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }

    if (!parsed.hostname) {
      return null;
    }

    return candidate;
  } catch {
    return null;
  }
};
