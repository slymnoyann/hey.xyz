// The runtime never merges conflicting Tailwind classes (attachmentFrame only
// toggles single classes), so it skips tailwind-merge's 25 KB. Only module
// constants it does not use go through this.
const flatten = (value) =>
  Array.isArray(value) ? value.flatMap(flatten) : value ? [String(value)] : [];

export default (...values) => values.flatMap(flatten).join(" ");
