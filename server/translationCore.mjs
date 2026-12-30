/**
 * Node entry point for the translation core.
 *
 * The logic lives in `supabase/functions/_shared/translationCore.ts`, which the
 * deployed Edge function imports. Keeping a second copy here is how the two
 * runtimes drifted apart (a batch size the client could never satisfy, a prompt
 * version older than the rows it wrote), so this file only re-exports it.
 *
 * The `.ts` import is resolved by Vite (dev server and vitest both transform it).
 */
export * from "../supabase/functions/_shared/translationCore.ts";
