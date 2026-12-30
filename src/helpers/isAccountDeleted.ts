import type { AccountLiteFragment } from "@/indexer/generated";

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

const isAccountDeleted = (account: AccountLiteFragment): boolean =>
  account.owner?.toLowerCase() === ZERO_ADDRESS;

export default isAccountDeleted;
