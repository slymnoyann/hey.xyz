export const formatTranslation = (
  message: string,
  params: Record<string, string | number>
): string => {
  let result = message;

  for (const [key, value] of Object.entries(params)) {
    result = result.replaceAll(`{${key}}`, String(value));
  }

  return result;
};
