/**
 * Node entry point for the server translation gate.
 *
 * The implementation lives in `supabase/functions/_shared/translationGate.ts`
 * so the dev handler and the deployed Edge function cannot disagree about what
 * counts as "already in the reader's language".
 */
export * from "../supabase/functions/_shared/translationGate.ts";
