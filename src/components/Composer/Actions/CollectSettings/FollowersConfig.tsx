import { UsersIcon } from "@heroicons/react/24/outline";
import ToggleWithHelper from "@/components/Shared/ToggleWithHelper";
import { useLocale } from "@/hooks/useLocale";
import { useCollectActionStore } from "@/store/non-persisted/post/useCollectActionStore";
import type { CollectActionType } from "@/types/hey";

interface FollowersConfigProps {
  setCollectType: (data: CollectActionType) => void;
}

const FollowersConfig = ({ setCollectType }: FollowersConfigProps) => {
  const { t } = useLocale();
  const { collectAction } = useCollectActionStore((state) => state);

  return (
    <div className="mt-5">
      <ToggleWithHelper
        description={t("home.composer.collect.exclusivityDescription")}
        heading={t("home.composer.collect.exclusivityHeading")}
        icon={<UsersIcon className="size-icon-lg" />}
        on={collectAction.followerOnly || false}
        setOn={() =>
          setCollectType({ followerOnly: !collectAction.followerOnly })
        }
      />
    </div>
  );
};

export default FollowersConfig;
