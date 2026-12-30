import { addTypenameToDocument } from "@apollo/client/utilities";
import { type DocumentNode, parse, print, visit } from "graphql";
import { describe, expect, it } from "vitest";
import { compactGraphql } from "@/helpers/compactGraphql";
import * as generated from "@/indexer/generated";

const documents = Object.entries(generated).filter(
  (entry): entry is [string, DocumentNode] =>
    entry[0].endsWith("Document") &&
    (entry[1] as DocumentNode | undefined)?.kind === "Document"
);

/** Fragment names replaced by their order of appearance. */
const withPlainNames = (document: DocumentNode): string => {
  const names = new Map<string, string>();
  const rename = (name: string): string => {
    names.set(name, names.get(name) ?? `n${names.size}`);
    return names.get(name) as string;
  };
  const renamed = visit(document, {
    FragmentDefinition: (node) => ({
      ...node,
      name: { ...node.name, value: rename(node.name.value) }
    }),
    FragmentSpread: (node) => ({
      ...node,
      name: { ...node.name, value: rename(node.name.value) }
    })
  });

  return print(renamed);
};

describe("compactGraphql", () => {
  it("covers the documents of the app", () => {
    expect(documents.length).toBeGreaterThan(50);
  });

  it.each(documents)("keeps the meaning of %s", (_name, document) => {
    const sent = addTypenameToDocument(document);
    const text = print(sent);
    const compact = compactGraphql(text);

    expect(withPlainNames(parse(compact))).toBe(withPlainNames(sent));
    expect(compact.length).toBeLessThan(text.length);
    expect(compactGraphql(compact)).toBe(compact);
  });
});
