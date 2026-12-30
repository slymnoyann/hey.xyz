export const maskSecret = (value: string | null | undefined): string => {
  const trimmed = value?.trim() ?? "";

  if (!trimmed) {
    return "••••";
  }

  if (trimmed.length <= 4) {
    return "••••";
  }

  return `•••• ${trimmed.slice(-4)}`;
};
