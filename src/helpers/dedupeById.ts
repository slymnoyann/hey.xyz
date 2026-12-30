export const dedupeById = <T extends { id: string }>(
  items: readonly T[]
): T[] => {
  if (items.length < 2) {
    return [...items];
  }

  const seen = new Set<string>();
  const out: T[] = [];

  for (const item of items) {
    const id = String(item.id);

    if (seen.has(id)) {
      continue;
    }

    seen.add(id);
    out.push(item);
  }

  return out;
};
