import type { Dispatch, SetStateAction } from "react";
import ToggleWithHelper from "@/components/Shared/ToggleWithHelper";
import Button from "@/components/Shared/UI/Button";
import { useLocale } from "@/hooks/useLocale";
import type { FollowersOnlyPostRuleConfig } from "@/indexer/generated";
import { usePostRulesStore } from "@/store/non-persisted/post/usePostRulesStore";

interface RulesProps {
  setShowModal: Dispatch<SetStateAction<boolean>>;
}

const Rules = ({ setShowModal }: RulesProps) => {
  const { t } = useLocale();
  const { rules = {}, setRules } = usePostRulesStore();

  const handleToggle = (key: keyof FollowersOnlyPostRuleConfig) => {
    const updated = { ...rules };

    if (updated[key]) {
      delete updated[key];
    } else {
      updated[key] = true;
    }

    const hasAny = Object.keys(updated).length > 0;
    setRules(hasAny ? updated : undefined);
  };

  return (
    <>
      <div className="m-5 space-y-5">
        <ToggleWithHelper
          description={t("home.composer.rules.restrictRepliesDescription")}
          heading={t("home.composer.rules.restrictRepliesHeading")}
          on={!!rules.repliesRestricted}
          setOn={() => handleToggle("repliesRestricted")}
        />
        <ToggleWithHelper
          description={t("home.composer.rules.restrictQuotesDescription")}
          heading={t("home.composer.rules.restrictQuotesHeading")}
          on={!!rules.quotesRestricted}
          setOn={() => handleToggle("quotesRestricted")}
        />
        <ToggleWithHelper
          description={t("home.composer.rules.restrictRepostsDescription")}
          heading={t("home.composer.rules.restrictRepostsHeading")}
          on={!!rules.repostRestricted}
          setOn={() => handleToggle("repostRestricted")}
        />
      </div>
      <div className="divider" />
      <div className="flex space-x-2 p-5">
        <Button
          className="ml-auto"
          onClick={() => {
            setRules(undefined);
            setShowModal(false);
          }}
          outline
        >
          {t("home.composer.cancel")}
        </Button>
        <Button onClick={() => setShowModal(false)}>
          {t("home.composer.save")}
        </Button>
      </div>
    </>
  );
};

export default Rules;
