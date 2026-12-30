import {
  ArrowRightIcon,
  CurrencyDollarIcon,
  PaintBrushIcon,
  ShieldCheckIcon
} from "@heroicons/react/24/outline";
import { Link } from "react-router";
import BackButton from "@/components/Shared/BackButton";
import PageLayout from "@/components/Shared/PageLayout";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import { groupSettingsPageLayoutProps } from "@/helpers/designSystem";
import useGroupRouteAddress from "@/hooks/useGroupRouteAddress";
import { useLocale } from "@/hooks/useLocale";

const GroupSettings = () => {
  const { t } = useLocale();
  const { address } = useGroupRouteAddress();

  const settingsPages = [
    {
      icon: <PaintBrushIcon className="size-icon-lg" />,
      title: t("group.settings.personalize"),
      url: `/g/${address}/settings/personalize`
    },
    {
      icon: <CurrencyDollarIcon className="size-icon-lg" />,
      title: t("group.settings.monetize"),
      url: `/g/${address}/settings/monetize`
    },
    {
      icon: <ShieldCheckIcon className="size-icon-lg" />,
      title: t("group.settings.rules"),
      url: `/g/${address}/settings/rules`
    }
  ];

  return (
    <PageLayout
      title={t("group.settings.title")}
      {...groupSettingsPageLayoutProps}
    >
      <Card>
        <CardHeader
          icon={<BackButton path={`/g/${address}`} />}
          title={t("group.settings.title")}
        />
        <div className="py-3">
          {settingsPages.map((page) => (
            <Link
              className="flex items-center justify-between px-5 py-3 transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
              key={page.url}
              to={page.url}
            >
              <div className="flex items-center space-x-2">
                {page.icon}
                <div>{page.title}</div>
              </div>
              <div>
                <ArrowRightIcon className="size-icon-sm" />
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </PageLayout>
  );
};

export default GroupSettings;
