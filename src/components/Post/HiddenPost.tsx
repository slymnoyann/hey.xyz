import { memo } from "react";
import Card from "@/components/Shared/UI/Card";
import getPublicationTypeLabel from "@/helpers/getPublicationTypeLabel";
import { useLocale } from "@/hooks/useLocale";

interface HiddenPostProps {
  type?: string;
}

const HiddenPost = ({ type = "Post" }: HiddenPostProps) => {
  const { t } = useLocale();
  const typeLabel = getPublicationTypeLabel(type);

  return (
    <Card className="!bg-surface-inset mt-2" variant="panel">
      <div className="px-4 py-3 text-sm">
        {t("post.hiddenByAuthor").replace("{type}", typeLabel)}
      </div>
    </Card>
  );
};

export default memo(HiddenPost);
