import authLink from "@/helpers/authLink";
import { createApolloClient } from "@/indexer/apollo/client";
import { startApolloCachePersistence } from "@/indexer/apollo/persistCache";

const authenticatedApolloClient = createApolloClient(authLink);

startApolloCachePersistence(authenticatedApolloClient.cache);

export default authenticatedApolloClient;
