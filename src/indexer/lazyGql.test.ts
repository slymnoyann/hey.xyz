import { gql as eagerGql } from "@apollo/client";
import { getOperationName } from "@apollo/client/utilities";
import { print } from "graphql";
import { describe, expect, it } from "vitest";
import { gql } from "./lazyGql";

describe("lazyGql", () => {
  it("produces the same AST as graphql-tag, fragments included", () => {
    const Fields = gql`
      fragment AccountFields on Account {
        address
      }
    `;
    const Query = gql`
      query Me {
        me {
          ...AccountFields
        }
      }
      ${Fields}
    `;
    const EagerFields = eagerGql`
      fragment AccountFields on Account {
        address
      }
    `;
    const EagerQuery = eagerGql`
      query Me {
        me {
          ...AccountFields
        }
      }
      ${EagerFields}
    `;

    expect(Query.kind).toBe("Document");
    expect(print(Query)).toBe(print(EagerQuery));
    expect(getOperationName(Query)).toBe("Me");
    expect(Query.definitions).toHaveLength(2);
    expect(Query.loc?.source.body).toContain("fragment AccountFields");
  });

  it("parses once and returns the same definitions on every read", () => {
    const Doc = gql`
      query A {
        a
      }
    `;

    expect(Doc.definitions).toBe(Doc.definitions);
  });

  it("dedupes shared nested fragments like graphql-tag", () => {
    const Base = gql`
      fragment Base on Account {
        address
      }
    `;
    const Name = gql`
      fragment Name on Account {
        ...Base
        username
      }
      ${Base}
    `;
    const Pic = gql`
      fragment Pic on Account {
        ...Base
        picture
      }
      ${Base}
    `;
    const Query = gql`
      query Q {
        me {
          ...Name
          ...Pic
        }
      }
      ${Name}
      ${Pic}
    `;
    const EBase = eagerGql`
      fragment Base on Account {
        address
      }
    `;
    const EName = eagerGql`
      fragment Name on Account {
        ...Base
        username
      }
      ${EBase}
    `;
    const EPic = eagerGql`
      fragment Pic on Account {
        ...Base
        picture
      }
      ${EBase}
    `;
    const EQuery = eagerGql`
      query Q {
        me {
          ...Name
          ...Pic
        }
      }
      ${EName}
      ${EPic}
    `;

    expect(print(Query)).toBe(print(EQuery));
    expect(Query.definitions.map((d) => d.kind)).toEqual(
      EQuery.definitions.map((d) => d.kind)
    );
  });
});
