import { concatHex, type Hex } from "viem";
import { base } from "viem/chains";

/**
 * Hey's Base Builder Code, issued by base.dev. ERC-8021 attribution is a suffix
 * appended to a transaction's calldata: contracts ignore the extra bytes, and
 * offchain indexers read the code back out afterwards to credit the app that
 * drove the transaction.
 *
 * It is worth having on every Base write the app makes. Without it, usage that
 * arrives through the web app rather than the Base App is unattributable, and
 * only the Base App's own path would ever count.
 */
export const BASE_BUILDER_CODE = "bc_lwql24s7";

/**
 * The chain the attribution belongs to. A Base Builder Code credits whoever
 * drove a Base transaction, so the same suffix on a Lens transaction would
 * attribute that transaction to the wrong place; the app writes to both chains
 * out of the same clients, which is why the chain is checked rather than assumed.
 */
export const BASE_BUILDER_CODE_CHAIN_ID = base.id;

/**
 * `Attribution.toDataSuffix({ codes: [BASE_BUILDER_CODE] })` from `ox/erc8021`,
 * precomputed and inlined.
 *
 * The suffix is `codes ∥ codesLength ∥ schemaId ∥ erc8021Marker`, a pure
 * function of the code, so deriving it at runtime would buy this app an `ox`
 * import on the boot path in exchange for a value that never changes.
 * `baseBuilderCode.test.ts` rebuilds it from the code and the spec, so the
 * constant cannot drift from what it claims to carry.
 */
export const BASE_BUILDER_CODE_DATA_SUFFIX: Hex =
  "0x62635f6c77716c323473370b0080218021802180218021802180218021";

/**
 * Appends Builder Code attribution to transaction calldata, and passes the
 * calldata through untouched on any other chain.
 *
 * `viem` grew a client-level `dataSuffix`, but it applies to every chain a client
 * serves, and this app serves Lens and Base from one client per connection.
 * Setting it there would stamp a Base Builder Code onto Lens transactions. The
 * per-call form arrived in `viem` 2.45 and `sendTransaction` still had no such
 * option in the installed 2.44, so the append is done here and handed over as
 * ordinary calldata, which produces exactly the bytes the official client-level
 * configuration would have.
 */
export const withBaseBuilderCode = (
  chainId: number,
  data?: Hex
): Hex | undefined =>
  chainId === BASE_BUILDER_CODE_CHAIN_ID
    ? concatHex([data ?? "0x", BASE_BUILDER_CODE_DATA_SUFFIX])
    : data;
