import { ApolloLink } from "@apollo/client";
import { applyHeldPostActions } from "@/helpers/heldPostActions";

/** Keeps the viewer's own recent actions in every lagging indexer response. */
export const heldPostActionsLink = new ApolloLink((operation, forward) =>
  forward(operation).map((result) => {
    const data = applyHeldPostActions(result.data);

    return data === result.data ? result : { ...result, data };
  })
);
