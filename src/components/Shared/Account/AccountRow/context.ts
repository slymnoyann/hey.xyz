import { createContext, type ReactNode, use } from "react";
import type { AccountLike } from "@/types/lensFragments";

interface AccountRowContextValue {
  account: AccountLike;
  linkToAccount: boolean;
}

const AccountRowContext = createContext<AccountRowContextValue | null>(null);

export const AccountRowProvider = AccountRowContext.Provider;

export const useAccountRowContext = (): AccountRowContextValue => {
  const value = use(AccountRowContext);

  if (!value) {
    throw new Error(
      "AccountRow components must be used within AccountRow.Root"
    );
  }

  return value;
};

export type AccountRowAvatarSize = "sm" | "compact" | "md" | "lg";

export const accountRowAvatarDimensions: Record<
  AccountRowAvatarSize,
  { className: string; size: number }
> = {
  compact: { className: "size-9", size: 36 },
  lg: { className: "size-14", size: 56 },
  md: { className: "size-11", size: 44 },
  sm: { className: "size-6", size: 24 }
};

export type AccountRowRootProps = {
  account: AccountLike;
  children: ReactNode;
  className?: string;
  linkToAccount?: boolean;
};
