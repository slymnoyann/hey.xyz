export const parseDecimalInput = (value: string): number | null => {
  const trimmed = value.trim();

  if (!trimmed || trimmed === "." || trimmed === ",") {
    return null;
  }

  const normalized = trimmed.replace(",", ".");
  const parsed = Number(normalized);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  return parsed;
};

export default parseDecimalInput;
