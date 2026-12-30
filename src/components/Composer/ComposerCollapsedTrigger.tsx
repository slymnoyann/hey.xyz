import { useComposerContext } from "@/components/Composer/useComposerContext";
import { AvatarImage } from "@/components/Shared/UI/Image";
import getAvatar from "@/helpers//getAvatar";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const ComposerCollapsedTrigger = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { actions, state } = useComposerContext();

  if (!state.supportsCollapsedComposer) {
    return null;
  }

  return (
    <button
      aria-label={t("home.composer.placeholder")}
      className={cn(
        "flex min-h-11 w-full cursor-text items-center gap-3 border-0 bg-transparent px-4 py-3 text-left sm:px-5",
        state.isComposerExpanded && "hidden"
      )}
      onClick={actions.handleCollapsedComposerClick}
      onMouseDown={actions.handleCollapsedComposerMouseDown}
      type="button"
    >
      <AvatarImage
        alt={t("shared.avatarAlt")}
        className="size-11 shrink-0 rounded-avatar border border-border-default bg-surface-inset"
        height={44}
        src={getAvatar(currentAccount)}
        width={44}
      />
      <span className="text-lg text-text-secondary leading-none">
        {t("home.composer.placeholder")}
      </span>
    </button>
  );
};

export default ComposerCollapsedTrigger;
