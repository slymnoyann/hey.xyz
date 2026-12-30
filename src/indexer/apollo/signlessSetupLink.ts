import { ApolloLink, type FetchResult, Observable } from "@apollo/client";
import { getMainDefinition } from "@apollo/client/utilities";
import {
  requestSignlessSetup,
  shouldOfferSignlessSetup
} from "@/helpers/signless/signlessSetupPrompt";

/**
 * Mutations that must be signed by the owner wallet whatever silent posting
 * does: managing account managers (silent posting's own setup among them),
 * moving funds, and creating a new account.
 */
const OWNER_WALLET_MUTATIONS = new Set([
  "AddAccountManager",
  "CreateAccountWithUsername",
  "Deposit",
  "EnableSignless",
  "RemoveAccountManager",
  "RemoveSignless",
  "UnwrapTokens",
  "UpdateAccountManager",
  "Withdraw",
  "WrapTokens"
]);

const SIGNATURE_REQUESTS = new Set([
  "SelfFundedTransactionRequest",
  "SponsoredTransactionRequest"
]);

/** True when Lens answered with a transaction for the wallet to sign. */
export const needsWalletSignature = (data: unknown): boolean =>
  Boolean(data) &&
  typeof data === "object" &&
  Object.values(data as Record<string, unknown>).some(
    (value) =>
      Boolean(value) &&
      typeof value === "object" &&
      SIGNATURE_REQUESTS.has(
        String((value as { __typename?: unknown }).__typename)
      )
  );

/**
 * Silent posting is set up the first time the reader does something that
 * needs it. When an action comes back as a transaction to sign and silent
 * posting is not ready, the setup dialog opens; once it is enabled the same
 * mutation is sent again, so Lens runs it without a wallet popup. If the
 * reader declines, the original answer goes on and the wallet signs it.
 */
export const signlessSetupLink = new ApolloLink((operation, forward) => {
  const definition = getMainDefinition(operation.query);

  if (
    definition.kind !== "OperationDefinition" ||
    definition.operation !== "mutation" ||
    OWNER_WALLET_MUTATIONS.has(operation.operationName)
  ) {
    return forward(operation);
  }

  return new Observable<FetchResult>((observer) => {
    let settling = false;
    let completed = false;
    let subscription = forward(operation).subscribe({
      complete: () => {
        completed = true;

        if (!settling) {
          observer.complete();
        }
      },
      error: (error) => observer.error(error),
      next: (result) => {
        if (!needsWalletSignature(result.data) || !shouldOfferSignlessSetup()) {
          observer.next(result);
          return;
        }

        settling = true;
        void requestSignlessSetup().then((outcome) => {
          if (outcome !== "enabled") {
            observer.next(result);

            if (completed) {
              observer.complete();
            }
            return;
          }

          subscription = forward(operation).subscribe(observer);
        });
      }
    });

    return () => subscription.unsubscribe();
  });
});
