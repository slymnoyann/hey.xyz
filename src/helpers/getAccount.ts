import { LENS_NAMESPACE } from "@/data/constants";
import { Regex } from "@/data/regex";
import type { AccountLiteFragment } from "@/indexer/generated";
import { getDeletedAccountLabel } from "./deletedAccountLabel";
import formatAddress from "./formatAddress";
import isAccountDeleted from "./isAccountDeleted";

interface AccountInfo {
  name: string;
  link: string;
  username: string;
}

const INVISIBLE_NAME_CHARS = /[\u200B-\u200D\u2060\uFEFF]/g;

const sanitizeDisplayName = (name?: null | string): null | string => {
  if (!name) {
    return null;
  }

  const sanitized = name
    .replace(Regex.accountNameFilter, " ")
    .replace(INVISIBLE_NAME_CHARS, "")
    .replace(/\s+/g, " ")
    .trim();

  return sanitized || null;
};

export { sanitizeDisplayName };

const UNKNOWN_ACCOUNT: AccountInfo = {
  link: "",
  name: "...",
  username: "..."
};

const getDeletedAccount = (): AccountInfo => ({
  link: "",
  name: getDeletedAccountLabel(),
  username: "deleted"
});

const getAccount = (account?: AccountLiteFragment): AccountInfo => {
  if (!account) {
    return UNKNOWN_ACCOUNT;
  }

  if (isAccountDeleted(account)) {
    return getDeletedAccount();
  }

  const { username, address } = account;

  const usernameValue = username?.value;
  const localName = username?.localName;

  const usernamePrefix = username ? "" : "#";
  const usernameValueOrAddress =
    (usernameValue?.includes(LENS_NAMESPACE) ? localName : usernameValue) ||
    formatAddress(address);

  const link =
    username && usernameValue.includes(LENS_NAMESPACE)
      ? `/u/${localName}`
      : `/account/${address}`;

  return {
    link,
    name: sanitizeDisplayName(account.metadata?.name) || usernameValueOrAddress,
    username: `${usernamePrefix}${usernameValueOrAddress}`
  };
};

export default getAccount;
