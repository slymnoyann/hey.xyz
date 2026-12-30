import { ShieldCheckIcon } from "@heroicons/react/24/outline";
import { motion } from "motion/react";
import AdminActions from "@/components/Group/Members/Actions";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import {
  type GroupFragment,
  PageSize,
  useAdminsForQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { accountsList } from "@/variants";

interface AdminsProps {
  group: GroupFragment;
  /** Modal keeps an inner scrollport; page uses the main column scroll. */
  layout?: "modal" | "page";
}

const Admins = ({ group, layout = "modal" }: AdminsProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  const { data, error, loading } = useAdminsForQuery({
    skip: !group.address,
    variables: {
      request: {
        address: group.address,
        pageSize: PageSize.Fifty
      }
    }
  });

  const accounts = data?.adminsFor.items.map((item) => item.account);
  const adminAddresses = accounts?.map((account) => account.address);

  if (loading) {
    return <AccountListShimmer />;
  }

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={error}
        title={t("group.admins.failedToLoad")}
      />
    );
  }

  if (!accounts?.length) {
    return (
      <div className="p-5">
        <EmptyState
          hideCard
          icon={<ShieldCheckIcon className="size-icon-3xl" />}
          message={t("group.admins.empty")}
        />
      </div>
    );
  }

  const list = (
    <>
      {accounts.map((account, index) => (
        <motion.div
          animate="visible"
          className={cn(
            "divider p-5",
            index === accounts.length - 1 && "border-b-0"
          )}
          initial="hidden"
          key={account.address}
          variants={accountsList}
        >
          <SingleAccount
            account={account}
            action={
              <AdminActions
                account={account}
                admins={adminAddresses}
                group={group}
              />
            }
            hideFollowButton={currentAccount?.address === account.address}
            hideUnfollowButton={currentAccount?.address === account.address}
            showBio
            showUserPreview={false}
          />
        </motion.div>
      ))}
    </>
  );

  if (layout === "page") {
    return <div className="min-h-0 w-full">{list}</div>;
  }

  return <div className="max-h-[80vh] overflow-y-auto">{list}</div>;
};

export default Admins;
