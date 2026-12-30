export const resolveInputAutocomplete = (
  type: string,
  explicit?: string
): string | undefined => {
  if (explicit !== undefined) {
    return explicit;
  }

  if (type === "email") {
    return "email";
  }

  if (type === "tel") {
    return "tel";
  }

  if (type === "url") {
    return "url";
  }

  if (type === "password") {
    return "current-password";
  }

  if (type === "search") {
    return "off";
  }

  return "off";
};
