import type { ReactNode } from "react";
import { memo } from "react";
import FallbackAccountName from "@/components/Shared/FallbackAccountName";
import { useLocale } from "@/hooks/useLocale";
import type { AccountLike } from "@/types/lensFragments";

interface AccountsProps {
  context?: string;
  accounts: AccountLike[];
}

const Accounts = ({ context, accounts }: AccountsProps) => {
  const { t } = useLocale();
  const andSep = ` ${t("common.conjunction.and")} `;
  const uniqueAccounts = accounts.filter((account, index, allAccounts) => {
    if (!account.address) {
      return true;
    }

    return (
      allAccounts.findIndex(
        (candidate) => candidate.address === account.address
      ) === index
    );
  });
  const accountOne = uniqueAccounts[0];
  const accountTwo = uniqueAccounts[1];
  const accountThree = uniqueAccounts[2];

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <>
      {children}
      {context && <span> {context}</span>}
    </>
  );

  if (uniqueAccounts.length === 1) {
    return (
      <Wrapper>
        <FallbackAccountName account={accountOne} />
      </Wrapper>
    );
  }

  if (uniqueAccounts.length === 2) {
    return (
      <Wrapper>
        <FallbackAccountName account={accountOne} separator={andSep} />
        <FallbackAccountName account={accountTwo} />
      </Wrapper>
    );
  }

  if (uniqueAccounts.length >= 3) {
    const additionalCount = uniqueAccounts.length - 3;

    return (
      <Wrapper>
        <FallbackAccountName account={accountOne} separator=", " />
        <FallbackAccountName
          account={accountTwo}
          separator={additionalCount === 0 ? andSep : ", "}
        />
        <FallbackAccountName
          account={accountThree}
          separator={
            additionalCount > 0 && (
              <span className="whitespace-nowrap">
                {andSep}
                {additionalCount}{" "}
                {additionalCount === 1
                  ? t("account.followersYouKnow.other")
                  : t("account.followersYouKnow.others")}
              </span>
            )
          }
        />
      </Wrapper>
    );
  }

  return null;
};

export default memo(Accounts);
