import Button from "@/components/Shared/UI/Button";
import Modal from "@/components/Shared/UI/Modal";
import { useLocale } from "@/hooks/useLocale";
import { ContentWarning } from "@/indexer/generated";
import { usePostContentWarningStore } from "@/store/non-persisted/post/usePostContentWarningStore";

const OPTIONS: Array<{
  descriptionKey:
    | "home.composer.contentWarning.noneDescription"
    | "home.composer.contentWarning.nsfwDescription"
    | "home.composer.contentWarning.sensitiveDescription"
    | "home.composer.contentWarning.spoilerDescription";
  labelKey:
    | "home.composer.contentWarning.none"
    | "home.composer.contentWarning.nsfw"
    | "home.composer.contentWarning.sensitive"
    | "home.composer.contentWarning.spoiler";
  value: ContentWarning | null;
}> = [
  {
    descriptionKey: "home.composer.contentWarning.noneDescription",
    labelKey: "home.composer.contentWarning.none",
    value: null
  },
  {
    descriptionKey: "home.composer.contentWarning.nsfwDescription",
    labelKey: "home.composer.contentWarning.nsfw",
    value: ContentWarning.Nsfw
  },
  {
    descriptionKey: "home.composer.contentWarning.spoilerDescription",
    labelKey: "home.composer.contentWarning.spoiler",
    value: ContentWarning.Spoiler
  },
  {
    descriptionKey: "home.composer.contentWarning.sensitiveDescription",
    labelKey: "home.composer.contentWarning.sensitive",
    value: ContentWarning.Sensitive
  }
];

interface ContentWarningSettingsProps {
  onClose: () => void;
  show: boolean;
}

const ContentWarningSettings = ({
  onClose,
  show
}: ContentWarningSettingsProps) => {
  const { t } = useLocale();
  const { contentWarning, setContentWarning } = usePostContentWarningStore();

  return (
    <Modal
      onClose={onClose}
      show={show}
      title={t("home.composer.contentWarning.title")}
    >
      <fieldset className="m-5 space-y-3">
        <legend className="sr-only">
          {t("home.composer.contentWarning.title")}
        </legend>
        {OPTIONS.map((option) => {
          const optionId = `composer-content-warning-${option.value ?? "none"}`;

          return (
            <label
              className="flex min-h-11 cursor-pointer items-start gap-3"
              htmlFor={optionId}
              key={optionId}
            >
              <input
                checked={contentWarning === option.value}
                className="mt-1 size-4 accent-brand-500"
                id={optionId}
                name="composer-content-warning"
                onChange={() => setContentWarning(option.value)}
                type="radio"
                value={option.value ?? ""}
              />
              <span>
                <span className="block font-medium text-sm text-text-primary">
                  {t(option.labelKey)}
                </span>
                <span className="mt-0.5 block text-sm text-text-secondary">
                  {t(option.descriptionKey)}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className="divider" />
      <div className="flex p-5">
        <Button className="ml-auto" onClick={onClose}>
          {t("home.composer.save")}
        </Button>
      </div>
    </Modal>
  );
};

export default ContentWarningSettings;
