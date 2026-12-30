import type { ApolloClient, DocumentNode, FetchPolicy } from "@apollo/client";
import {
  type FieldNode,
  Kind,
  type OperationDefinitionNode,
  type VariableDefinitionNode
} from "graphql";

/** Lens refuses a query with more top-level fields. */
const FIELDS_PER_QUERY = 10;

const documentsBySource = new WeakMap<
  DocumentNode,
  Map<number, DocumentNode>
>();

const nameNode = (value: string) => ({ kind: Kind.NAME, value }) as const;
const variableNode = (value: string) =>
  ({ kind: Kind.VARIABLE, name: nameNode(value) }) as const;

/** `r0: group(request: $r0) {…} r1: group(request: $r1) {…} …` */
const joinDocument = (source: DocumentNode, count: number): DocumentNode => {
  const known = documentsBySource.get(source)?.get(count);

  if (known) {
    return known;
  }

  const operation = source.definitions.find(
    (node): node is OperationDefinitionNode =>
      node.kind === Kind.OPERATION_DEFINITION
  );
  const field = operation?.selectionSet.selections[0] as FieldNode | undefined;
  const variable = operation?.variableDefinitions?.[0];

  if (!operation || !field || !variable) {
    throw new Error("queryTogether needs a query of one field and one request");
  }

  const names = Array.from({ length: count }, (_, index) => `r${index}`);
  const joined: DocumentNode = {
    definitions: source.definitions.map((node) =>
      node === operation
        ? {
            ...operation,
            selectionSet: {
              ...operation.selectionSet,
              selections: names.map(
                (name): FieldNode => ({
                  ...field,
                  alias: nameNode(name),
                  arguments: field.arguments?.map((argument) => ({
                    ...argument,
                    value: variableNode(name)
                  }))
                })
              )
            },
            variableDefinitions: names.map(
              (name): VariableDefinitionNode => ({
                ...variable,
                variable: variableNode(name)
              })
            )
          }
        : node
    ),
    kind: Kind.DOCUMENT
  };

  const documents = documentsBySource.get(source) ?? new Map();
  documents.set(count, joined);
  documentsBySource.set(source, documents);

  return joined;
};

/**
 * Many reads of one kind in a few queries. Asked for one by one, thirty-six
 * communities sent the same query text thirty-six times: 60 KB up a phone's
 * line. The cache keeps a field under its name and arguments, not its alias, so
 * each answer is also there for the single query.
 *
 * Answers come in the order of `requests`; null for one that failed.
 */
export const queryTogether = async <Field>(
  client: ApolloClient<unknown>,
  document: DocumentNode,
  requests: readonly object[],
  fetchPolicy: FetchPolicy = "cache-first"
): Promise<(Field | null)[]> => {
  const chunks: (readonly object[])[] = [];

  for (let offset = 0; offset < requests.length; offset += FIELDS_PER_QUERY) {
    chunks.push(requests.slice(offset, offset + FIELDS_PER_QUERY));
  }

  const answers = await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const { data } = await client.query<Record<string, Field | null>>({
          errorPolicy: "all",
          fetchPolicy,
          query: joinDocument(document, chunk.length),
          variables: Object.fromEntries(
            chunk.map((request, index) => [`r${index}`, request])
          )
        });

        return chunk.map((_, index) => data?.[`r${index}`] ?? null);
      } catch {
        return chunk.map(() => null);
      }
    })
  );

  return answers.flat();
};
