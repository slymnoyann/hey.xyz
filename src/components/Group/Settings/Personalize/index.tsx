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
import GroupSettingsForm from "./Form";

const PersonalizeSettings = () => {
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
        title={t("group.settings.title")}
        {...groupSettingsPageLayoutProps}
      >
        <Card>
          <CardHeader
            icon={<BackButton path={`/g/${address}/settings`} />}
            title={t("group.settings.personalize")}
          />
          <div aria-busy="true" className="space-y-5 p-5">
            <div className="space-y-2">
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="h-32 w-full rounded-control" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="size-20 rounded-control" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="h-11 w-full rounded-control" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="h-24 w-full rounded-control" />
            </div>
            <div className="flex justify-end">
              <Skeleton className="h-10 w-28 rounded-full" />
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
      title={t("group.settings.title")}
      {...groupSettingsPageLayoutProps}
    >
      <GroupSettingsForm group={group} />
    </PageLayout>
  );
};

export default PersonalizeSettings;
