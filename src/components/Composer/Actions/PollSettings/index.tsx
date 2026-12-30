import { useEffect } from "react";
import {
  composerToolbarActionActiveClassName,
  composerToolbarActionClassName
} from "@/components/Composer/composerToolbarStyles";
import { PollIcon } from "@/components/Shared/Icons/PollIcon";
import Tooltip from "@/components/Shared/UI/Tooltip";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import { usePollActionStore } from "@/store/non-persisted/post/usePollActionStore";

interface PollSettingsProps {
  autoOpen?: boolean;
  onAutoOpenHandled?: () => void;
}

const PollSettings = ({
  autoOpen = false,
  onAutoOpenHandled
}: PollSettingsProps) => {
  const { t } = useLocale();
  const { pollAction, reset, setPollAction } = usePollActionStore();

  useEffect(() => {
    if (!autoOpen) {
      return;
    }

    onAutoOpenHandled?.();
    if (!pollAction.enabled) {
      setPollAction({ ...pollAction, enabled: true });
    }
  }, [autoOpen, onAutoOpenHandled, pollAction, setPollAction]);

  const handleToggle = () => {
    hapticSelection();

    if (pollAction.enabled) {
      reset();
      return;
    }

    setPollAction({ ...pollAction, enabled: true });
  };

  return (
    <Tooltip content={t("home.composer.toolbarPoll")} placement="top" withDelay>
      <button
        aria-label={t("home.composer.poll.moduleAria")}
        aria-pressed={pollAction.enabled}
        className={cn(
          composerToolbarActionClassName,
          pollAction.enabled && composerToolbarActionActiveClassName
        )}
        onClick={handleToggle}
        type="button"
      >
        <PollIcon className="size-icon-lg" />
      </button>
    </Tooltip>
  );
};

export default PollSettings;
