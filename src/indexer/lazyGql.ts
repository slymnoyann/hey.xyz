import { gql as parseGql } from "@apollo/client";
import {
  type DefinitionNode,
  type DocumentNode,
  Kind,
  type Location,
  parse,
  Source
} from "graphql";

/**
 * Drop-in `gql` for the generated documents: parses on first use, and parses
 * every fragment exactly once.
 *
 * `generated.ts` declares ~230 documents and every `gql` template used to be
 * parsed the moment the module loaded (~800 ms of main-thread work under a
 * Lighthouse mobile CPU profile, before the first post could render), and
 * graphql-tag re-parses the full text of every interpolated fragment inside
 * each operation, so fragment-heavy queries were parsed several times over.
 *
 * Here a document is a DocumentNode whose `definitions`/`loc` are built on
 * first read: only its own text is parsed, interpolated fragment documents
 * contribute their already-parsed definitions, and duplicate fragments are
 * dropped by name, first occurrence wins — the same definitions, in the same
 * order, that graphql-tag produced. Apollo (keys caches on the object, reads
 * `kind`/`definitions`) and graphql `print`/`visit` see an identical AST.
 */
type LazyDocument = DocumentNode & { readonly __lazyGql: true };

const isDocument = (value: unknown): value is DocumentNode =>
  Boolean(value) &&
  typeof value === "object" &&
  (value as { kind?: unknown }).kind === "Document";

const fragmentName = (definition: DefinitionNode): string | null =>
  definition.kind === "FragmentDefinition" ? definition.name.value : null;

const realise = (
  strings: TemplateStringsArray,
  values: unknown[]
): DocumentNode => {
  // Anything but document interpolation: let graphql-tag handle it.
  if (!values.every(isDocument)) {
    return parseGql(strings, ...values);
  }

  const ownText = strings.join("");
  const own = parse(ownText, { noLocation: true });
  const definitions: DefinitionNode[] = [];
  const seenFragments = new Set<string>();
  const add = (definition: DefinitionNode) => {
    const name = fragmentName(definition);

    if (name) {
      if (seenFragments.has(name)) {
        return;
      }

      seenFragments.add(name);
    }

    definitions.push(definition);
  };

  for (const definition of own.definitions) {
    add(definition);
  }

  let body = ownText;

  for (const fragmentDocument of values) {
    for (const definition of fragmentDocument.definitions) {
      add(definition);
    }

    body += fragmentDocument.loc?.source.body ?? "";
  }

  const loc = {
    end: body.length,
    source: new Source(body),
    start: 0
  } as unknown as Location;

  return { definitions, kind: Kind.DOCUMENT, loc };
};

export const gql = (
  strings: TemplateStringsArray,
  ...values: unknown[]
): DocumentNode => {
  let parsed: DocumentNode | null = null;
  const get = (): DocumentNode => {
    if (!parsed) {
      parsed = realise(strings, values);
    }

    return parsed;
  };

  const lazy = {
    __lazyGql: true as const,
    get definitions() {
      return get().definitions;
    },
    kind: "Document" as const,
    get loc() {
      return get().loc;
    }
  };

  return lazy as unknown as LazyDocument;
};

export default gql;
