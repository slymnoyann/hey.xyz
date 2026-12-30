export interface PaintedHighlightsDropFacts {
  collapsed: boolean;
  engagement: boolean;
  inInput: boolean;
  lowSubstance: boolean;
  suppressed: boolean;
  visible: boolean;
  withinWindow: boolean;
}

export type PaintedHighlightsDropRule =
  | "collapsed-repost"
  | "engagement"
  | "home-visibility"
  | "low-substance"
  | "removed-before-prepare"
  | "suppressed-author"
  | "unknown"
  | "window";

/**
 * Which prepare step removed a card that had already painted.
 * The first failing step wins, in the same order the feed applies them.
 */
export const explainPaintedHighlightsDrop = (
  facts: PaintedHighlightsDropFacts
): PaintedHighlightsDropRule => {
  if (!facts.inInput) {
    if (facts.lowSubstance) {
      return "low-substance";
    }

    if (!facts.visible) {
      return "home-visibility";
    }

    if (!facts.withinWindow) {
      return "window";
    }

    return "removed-before-prepare";
  }

  if (!facts.withinWindow) {
    return "window";
  }

  if (facts.lowSubstance) {
    return "low-substance";
  }

  if (!facts.collapsed) {
    return "collapsed-repost";
  }

  if (!facts.engagement) {
    return "engagement";
  }

  if (facts.suppressed) {
    return "suppressed-author";
  }

  return "unknown";
};

interface RetainPaintedHighlightsItemsOptions<T extends { id: string }> {
  containedIds?: (item: T) => readonly string[];
  onDrop?: (item: T) => void;
}

/**
 * A later rank page may only append. A card that already painted keeps its
 * place; a replacement that merely rewraps the same post is not a second row.
 */
export const retainPaintedHighlightsItems = <T extends { id: string }>(
  painted: readonly T[],
  next: readonly T[],
  options: RetainPaintedHighlightsItemsOptions<T> = {}
): T[] => {
  if (painted.length === 0) {
    return [...next];
  }

  const containedIds = options.containedIds ?? ((item: T) => [item.id]);
  const nextById = new Map(next.map((item) => [item.id, item]));
  const retained: T[] = [];
  const covered = new Set<string>();

  for (const item of painted) {
    const fresh = nextById.get(item.id);

    if (!fresh) {
      options.onDrop?.(item);
    }

    const kept = fresh ?? item;
    retained.push(kept);

    for (const id of containedIds(kept)) {
      covered.add(id);
    }
  }

  for (const item of next) {
    if (retained.some((existing) => existing.id === item.id)) {
      continue;
    }

    const ids = containedIds(item);

    if (ids.some((id) => covered.has(id))) {
      continue;
    }

    retained.push(item);

    for (const id of ids) {
      covered.add(id);
    }
  }

  return retained;
};
