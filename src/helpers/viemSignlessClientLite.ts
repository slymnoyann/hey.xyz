/**
 * Client-construction surface for signless writes.
 *
 * `await import("viem")` resolves to the collapsed initial chunk, which only
 * exports mangled names in production. The preload wrapper hides the namespace
 * from the bundler, so a destructured `createWalletClient` came back `undefined`
 * and `createSignlessWalletClient` threw `TypeError: i is not a function` before
 * the prepay transaction could be signed. Re-exporting from a source module
 * gives the bundler a dynamic-only chunk whose exports keep their real names,
 * the same reason `viemPublicClientLite` exists.
 */
export { createPublicClient, createWalletClient } from "viem";
