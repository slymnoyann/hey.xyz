import { Link } from "react-router";
import Select from "@/components/Shared/UI/Select";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { useLocale } from "@/hooks/useLocale";
import { MetadataLicenseType } from "@/indexer/generated";
import { usePostLicenseStore } from "@/store/non-persisted/post/usePostLicenseStore";

const getLicenseLabels = (
  licenseId: MetadataLicenseType,
  t: ReturnType<typeof useLocale>["t"]
): { helper: string; label: string } | null => {
  switch (licenseId) {
    case MetadataLicenseType.Cco:
      return {
        helper: t("home.composer.collect.licenseCcoHelper"),
        label: t("home.composer.collect.licenseCcoLabel")
      };
    case MetadataLicenseType.TbnlCdNplLegal:
      return {
        helper: t("home.composer.collect.licenseCommercialHelper"),
        label: t("home.composer.collect.licenseCommercialLabel")
      };
    case MetadataLicenseType.TbnlNcDNplLegal:
      return {
        helper: t("home.composer.collect.licensePersonalHelper"),
        label: t("home.composer.collect.licensePersonalLabel")
      };
    default:
      return null;
  }
};

const LicensePicker = () => {
  const { t } = useLocale();
  const { license, setLicense } = usePostLicenseStore();

  const licenseOptions = Object.values(MetadataLicenseType)
    .map((type) => {
      const labels = getLicenseLabels(type, t);
      if (!labels) {
        return null;
      }

      return {
        label: labels.label,
        selected: license === type,
        value: type
      };
    })
    .filter((option) => option !== null);

  const options: {
    label: string;
    selected: boolean;
    value: MetadataLicenseType | null;
  }[] = [
    {
      label: t("home.composer.collect.licenseAllRights"),
      selected: license === null,
      value: null
    },
    ...licenseOptions
  ];

  const licenseHelper = license
    ? (getLicenseLabels(license, t)?.helper ??
      t("home.composer.collect.licenseNoGrant"))
    : t("home.composer.collect.licenseNoGrant");

  return (
    <div className="my-5">
      <div className="mb-2 flex items-center justify-between">
        <b>{t("home.composer.collect.license")}</b>
        <Tooltip
          content={
            <div className="max-w-xs py-2 leading-snug">
              {t("home.composer.collect.licenseTooltip")}
            </div>
          }
          placement="top"
        >
          <div className="text-sm text-text-secondary">
            {t("home.composer.collect.licenseWhatsThis")}
          </div>
        </Tooltip>
      </div>
      <Select
        onChange={(value) => setLicense(value as MetadataLicenseType)}
        options={options as any}
      />
      <div className="linkify mt-2 text-sm text-text-secondary">
        {licenseHelper}
        <Link
          className="ml-1.5"
          rel="noreferrer noopener"
          target="_blank"
          to="https://yoginth.notion.site/60f9d82c5a274a88b8444611c7a8a94a"
        >
          {t("home.composer.collect.licenseLearnMore")}
        </Link>
      </div>
    </div>
  );
};

export default LicensePicker;
