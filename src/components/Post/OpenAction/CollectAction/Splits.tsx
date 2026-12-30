import { Link } from "react-router";
import AccountLink from "@/components/Shared/Account/AccountLink";
import Skeleton from "@/components/Shared/Skeleton";
import Slug from "@/components/Shared/Slug";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { BLOCK_EXPLORER_URL, TRANSFORMS } from "@/data/constants";
import formatAddress from "@/helpers//formatAddress";
import getAccount from "@/helpers//getAccount";
import getAvatar from "@/helpers//getAvatar";
import { useLocale } from "@/hooks/useLocale";
import {
  type RecipientPercent,
  useAccountsBulkQuery
} from "@/indexer/generated";

interface SplitsProps {
  recipients: RecipientPercent[];
}

const Splits = ({ recipients }: SplitsProps) => {
  const { t } = useLocale();
  const { data: recipientAccountsData, loading } = useAccountsBulkQuery({
    skip: !recipients?.length,
    variables: {
      request: { addresses: recipients?.map((r) => r.address) }
    }
  });

  if (!recipients.length) {
    return null;
  }

  const getAccountByAddress = (address: string) => {
    const accounts = recipientAccountsData?.accountsBulk;
    if (accounts) {
      return accounts.find((a) => a.address === address);
    }
  };

  return (
    <div className="space-y-2 pt-3">
      <div className="mb-2 font-bold">{t("post.collect.feeRecipients")}</div>
      {recipients.map((recipient) => {
        const { address, percent } = recipient;
        const account = getAccountByAddress(address);

        return (
          <div
            className="flex items-center justify-between text-sm"
            key={address}
          >
            <div className="flex w-full items-center space-x-2">
              {loading ? (
                <>
                  <Skeleton className="size-5 rounded-full" />
                  <Skeleton className="h-3 w-1/4 rounded-full" />
                </>
              ) : (
                <>
                  <AvatarImage
                    alt={t("shared.avatarAlt")}
                    className="size-5 rounded-avatar border border-border-default bg-surface-inset"
                    height={20}
                    src={getAvatar(account, TRANSFORMS.AVATAR_TINY)}
                    width={20}
                  />
                  {account ? (
                    <AccountLink account={account}>
                      <Slug slug={getAccount(account).username} />
                    </AccountLink>
                  ) : (
                    <Link
                      rel="noreferrer noopener"
                      target="_blank"
                      to={`${BLOCK_EXPLORER_URL}/address/${address}`}
                    >
                      {formatAddress(address, 6)}
                    </Link>
                  )}
                </>
              )}
            </div>
            <div className="font-bold">{percent}%</div>
          </div>
        );
      })}
    </div>
  );
};

export default Splits;
