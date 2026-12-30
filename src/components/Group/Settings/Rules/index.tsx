import Custom404 from "@/components/Shared/404";
import Custom500 from "@/components/Shared/500";
import BackButton from "@/components/Shared/BackButton";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayout from "@/components/Shared/PageLayout";
import Skeleton from "@/components/Shared/Skeleton";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import { groupSettingsPageLayoutProps } from "@/helpers/designSystem";
import useGroupRouteAddress from "@/hooks/useGroupRouteAddress";
import { useLocale } from "@/hooks/useLocale";
import { useGroupQuery } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import ApprovalRule from "./ApprovalRule";

const RulesSettings = () => {
  const { t } = useLocale();
  const { address } = useGroupRouteAddress();
  const { currentAccount } = useAccountStore();

  const { data, loading, error } = useGroupQuery({
    skip: !address,
    variables: { request: { group: address } }
  });

  if (!address) {
    return null;
  }

  if (loading) {
    return (
      <PageLayout
        title={t("group.settings.rulesTitle")}
        {...groupSettingsPageLayoutProps}
      >
        <Card>
          <CardHeader
            icon={<BackButton path={`/g/${address}/settings`} />}
            title={t("group.settings.rules")}
          />
          <div aria-busy="true" className="space-y-4 p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 w-44 rounded" />
                <Skeleton className="h-3.5 w-3/4 rounded" />
              </div>
              <Skeleton className="h-6 w-11 shrink-0 rounded-full" />
            </div>
          </div>
        </Card>
      </PageLayout>
    );
  }

  if (error) {
    return <Custom500 />;
  }

  const group = data?.group;

  if (!currentAccount) {
    return <NotLoggedIn variant="groups" />;
  }

  if (!group || currentAccount?.address !== group.owner) {
    return <Custom404 />;
  }

  return (
    <PageLayout
      title={t("group.settings.rulesTitle")}
      {...groupSettingsPageLayoutProps}
    >
      <Card>
        <CardHeader
          icon={<BackButton path={`/g/${group.address}/settings`} />}
          title={t("group.settings.rules")}
        />
        <ApprovalRule group={group} />
      </Card>
    </PageLayout>
  );
};

export default RulesSettings;
