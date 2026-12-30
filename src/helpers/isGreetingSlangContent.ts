const GREETING_SLANG_RUN_PATTERN = /^(?:gm|gn)+$/i;

/** Crypto slang greetings (`gm` / `gn`), ignoring emoji and punctuation. */
export const isGreetingSlangContent = (content: string): boolean => {
  const tokens = content
    .replace(/\p{Extended_Pictographic}/gu, " ")
    .replace(/[^\p{L}\s]/gu, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return (
    tokens.length > 0 &&
    tokens.every((token) => GREETING_SLANG_RUN_PATTERN.test(token))
  );
};
