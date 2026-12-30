import { MenuItem } from "@headlessui/react";
import { LanguageIcon } from "@heroicons/react/24/outline";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import cn from "@/helpers/cn";
import getPostData from "@/helpers/getPostData";
import { profileOverflowMenuItemClassName } from "@/helpers/profileActionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import type { TranslationErrorKind } from "@/helpers/translate/postTranslationService";
import resolveTranslationContext from "@/helpers/translate/resolveTranslationContext";
import {
  canOfferManualPostTranslation,
  hasCachedPostTranslationForLocale,
  triggerManualPostTranslation
} from "@/helpers/translate/triggerManualPostTranslation";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import {
  postManualTranslationStore,
  usePostShowOriginal
} from "@/store/non-persisted/post/usePostManualTranslationStore";

interface TranslatePostProps {
  post: PostFragment;
}

const TranslatePost = ({ post }: TranslatePostProps) => {
  const { locale, t } = useLocale();
  const [isTranslating, setIsTranslating] = useState(false);
  const postId = String(post.id);
  const showOriginal = usePostShowOriginal(postId);
  const filteredContent = getPostData(post.metadata)?.content || "";
  const translationContext = useMemo(
    () => resolveTranslationContext(post.quoteOf, post.commentOn),
    [post.commentOn, post.quoteOf]
  );

  const canTranslate = useMemo(
    () => canOfferManualPostTranslation(filteredContent, locale),
    [filteredContent, locale]
  );

  const hasCachedTranslation = useMemo(
    () => hasCachedPostTranslationForLocale(filteredContent, locale),
    [filteredContent, locale]
  );

  // Once translated, the card already exposes an inline Original/Translation
  // toggle right beneath the header; keep the overflow menu for manual translate.
  if (!canTranslate || hasCachedTranslation) {
    return null;
  }

  const handleToggleTranslationView = (): void => {
    postManualTranslationStore
      .getState()
      .setShowOriginal(postId, !showOriginal);
  };

  const handleTranslate = async (): Promise<void> => {
    postManualTranslationStore.getState().requestTranslation(postId);
    setIsTranslating(true);

    const errorKindState: { current: TranslationErrorKind } = {
      current: "failed"
    };

    try {
      const outcome = await triggerManualPostTranslation(
        postId,
        filteredContent,
        locale,
        {
          context: translationContext ?? undefined,
          onError: (kind) => {
            errorKindState.current = kind;
          },
          skipRequestSignal: true
        }
      );

      if (
        outcome === "cached" ||
        outcome === "translated" ||
        outcome === "skipped"
      ) {
        return;
      }

      if (outcome === "unchanged") {
        toast.info(t("post.menu.translateUnchanged"));
        return;
      }

      if (outcome === "failed") {
        const errorKind = errorKindState.current;
        const message =
          errorKind === "offline"
            ? t("post.translate.failedOffline")
            : errorKind === "rate-limited"
              ? t("post.translate.failedRateLimited")
              : errorKind === "timeout"
                ? t("post.translate.failedTimeout")
                : t("post.menu.translateFailed");

        toast.error(message);
      }
    } finally {
      setIsTranslating(false);
    }
  };

  const handleMenuAction = (): void => {
    if (hasCachedTranslation) {
      handleToggleTranslationView();
      return;
    }

    void handleTranslate();
  };

  const menuLabel = isTranslating
    ? t("post.translate.loading")
    : hasCachedTranslation
      ? showOriginal
        ? t("post.menu.showTranslation")
        : t("post.translate.showOriginal")
      : t("post.menu.translate");

  return (
    <MenuItem
      aria-disabled={isTranslating}
      as="div"
      className={({ focus }) =>
        cn(
          { "dropdown-active": focus },
          profileOverflowMenuItemClassName,
          isTranslating && "pointer-events-none opacity-50"
        )
      }
      onClick={(event) => {
        stopEventPropagation(event);

        if (isTranslating) {
          return;
        }

        umami.track(
          hasCachedTranslation
            ? "toggle_post_translation_view"
            : "manual_translate_post"
        );
        handleMenuAction();
      }}
    >
      <LanguageIcon className="size-icon-sm shrink-0" />
      <div>{menuLabel}</div>
    </MenuItem>
  );
};

export default TranslatePost;
