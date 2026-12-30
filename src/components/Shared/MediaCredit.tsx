import { buildImageCreditText } from "@/helpers/seo/visibleContentImage";
import { useLocale } from "@/hooks/useLocale";

interface MediaCreditProps {
  /** Render inline so it can share a row with the post's timestamp meta. */
  inline?: boolean;
  name: string;
  username?: string | null;
}

const MediaCredit = ({ inline = false, name, username }: MediaCreditProps) => {
  const { t } = useLocale();
  const credit = buildImageCreditText(name, username);
  const content = (
    <>
      <span className="sr-only">{t("common.accessibility.imageCredit")}: </span>
      {credit}
    </>
  );

  if (inline) {
    return <span data-hey-media-credit>{content}</span>;
  }

  return (
    <p className="mt-2 text-text-secondary text-xs" data-hey-media-credit>
      {content}
    </p>
  );
};

export default MediaCredit;
