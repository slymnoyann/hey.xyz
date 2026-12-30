import {
  AdjustmentsHorizontalIcon,
  ArrowTrendingUpIcon,
  FaceSmileIcon,
  GifIcon,
  PhotoIcon
} from "@heroicons/react/24/outline";
import type { ComponentType, MouseEvent, SVGProps } from "react";
import { memo, useCallback, useEffect, useRef } from "react";
import {
  composerToolbarActionClassName,
  composerToolbarDividerClassName,
  composerToolbarRowClassName,
  composerToolbarSubmitClassName
} from "@/components/Composer/composerToolbarStyles";
import { useSignupStore } from "@/components/Shared/Auth/Signup/signupStore";
import { PollIcon } from "@/components/Shared/Icons/PollIcon";
import Button from "@/components/Shared/UI/Button";
import { AvatarImage } from "@/components/Shared/UI/Image";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { Caption } from "@/components/Shared/UI/Typography";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { FEED_POST_FRAME_PADDING_CLASS } from "@/data/constants";
import cn from "@/helpers/cn";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { prefetchStockPickerCatalog } from "@/helpers/navigation/routeDataPrefetch";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { useComposerRouteFeedStore } from "@/store/non-persisted/composer/useComposerRouteFeedStore";
import { setHomeComposePromptVisible } from "@/store/non-persisted/home/useHomeComposePromptVisibilityStore";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import {
  type ComposerInitialTool,
  useNewPostModalStore
} from "@/store/non-persisted/modal/useNewPostModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

type ToolIcon = ComponentType<SVGProps<SVGSVGElement>>;

/**
 * The composer row above the feed. Every action forwards its intent via
 * `initialTool` so clicking Media, Emoji, GIF, Poll, Stock, or Options opens
 * the composer with that exact tool ready instead of an empty modal.
 * Text formatting (B / I / S) stays inside the real editor where text exists.
 */
/**
 * The six tools always fit beside the button: on a narrow phone they move
 * closer together. The composer's own bar scrolls instead, and here that left
 * the last tool cut in half under the button's fade.
 */
const PROMPT_TOOL_CLASS = cn(composerToolbarActionClassName, "min-w-0 shrink");

const PROMPT_TOOLS: {
  icon: ToolIcon;
  labelKey: TranslationKey;
  tool: ComposerInitialTool;
  tooltipKey: TranslationKey;
}[] = [
  {
    icon: PhotoIcon,
    labelKey: "home.composer.attachMedia",
    tool: "media",
    tooltipKey: "home.composer.attachMedia"
  },
  {
    icon: FaceSmileIcon,
    labelKey: "home.composer.emoji",
    tool: "emoji",
    tooltipKey: "home.composer.emoji"
  },
  {
    icon: GifIcon,
    labelKey: "home.composer.gif",
    tool: "gif",
    tooltipKey: "home.composer.gif"
  },
  {
    icon: AdjustmentsHorizontalIcon,
    labelKey: "home.composer.postOptions.toolbar",
    tool: "options",
    tooltipKey: "home.composer.postOptions.toolbar"
  },
  {
    icon: PollIcon,
    labelKey: "home.composer.poll.moduleAria",
    tool: "poll",
    tooltipKey: "home.composer.toolbarPoll"
  },
  {
    icon: ArrowTrendingUpIcon,
    labelKey: "home.composer.stockPicker.toolbar",
    tool: "stock",
    tooltipKey: "home.composer.stockPicker.toolbar"
  }
];

const HomeComposePrompt = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { openComposeModal } = useNewPostModalStore();
  const { setShowAuthModal } = useAuthModalStore();
  const { setScreen: setSignupScreen } = useSignupStore();
  const { routeComposerFeed, routeComposerGroup } = useComposerRouteFeedStore();
  const scrollRef = useOptionalMainColumnScrollRef();
  const promptRef = useRef<HTMLDivElement>(null);
  const placeholder = t("home.composer.placeholder");

  useEffect(() => {
    const node = promptRef.current;

    if (!node) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setHomeComposePromptVisible(false);
      return;
    }

    const scrollRoot =
      scrollRef?.current ?? node.closest<HTMLElement>(".main-scroll-column");
    const stickyBar = scrollRoot?.querySelector<HTMLElement>(
      "[data-sticky-feed-bar]"
    );
    const occludedTop = stickyBar
      ? Math.round(stickyBar.getBoundingClientRect().height)
      : 0;

    const observer = new IntersectionObserver(
      (entries) => {
        const lastEntry = entries[entries.length - 1];

        if (lastEntry) {
          setHomeComposePromptVisible(lastEntry.isIntersecting);
        }
      },
      {
        root: scrollRoot ?? null,
        rootMargin: `-${occludedTop}px 0px 0px 0px`
      }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      setHomeComposePromptVisible(false);
    };
  }, [scrollRef]);

  const handleOpenComposer = useCallback(
    (initialTool?: ComposerInitialTool) => {
      hapticSelection();

      try {
        umami.track("open_composer", {
          surface: "home_feed_prompt",
          ...(initialTool ? { tool: initialTool } : {})
        });
      } catch {
        //
      }

      openComposeModal({
        feed: routeComposerFeed,
        group: routeComposerGroup,
        initialTool
      });
    },
    [openComposeModal, routeComposerFeed, routeComposerGroup]
  );

  const handleToolClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>, tool: ComposerInitialTool) => {
      event.stopPropagation();
      handleOpenComposer(tool);
    },
    [handleOpenComposer]
  );

  const handleJoinClick = useCallback(() => {
    hapticSelection();
    try {
      umami.track("open_signup", { surface: "home_feed_prompt" });
    } catch {
      //
    }
    setSignupScreen("choose");
    setShowAuthModal(true, "signup");
  }, [setShowAuthModal, setSignupScreen]);

  const handleLoginClick = useCallback(() => {
    hapticSelection();
    try {
      umami.track("open_login", { surface: "home_feed_prompt" });
    } catch {
      //
    }
    setShowAuthModal(true, "login");
  }, [setShowAuthModal]);

  if (!currentAccount) {
    return (
      <div
        className={cn(
          "border-border-default border-b bg-surface-raised",
          FEED_POST_FRAME_PADDING_CLASS,
          "py-3"
        )}
        ref={promptRef}
      >
        <div className="flex min-h-11 items-center gap-x-1.5 sm:gap-x-3">
          <span
            aria-hidden
            className="mr-1.5 hidden size-9 shrink-0 items-center justify-center rounded-avatar bg-brand-500/10 sm:mr-0 md:size-11 min-[390px]:flex"
          >
            <img
              alt=""
              className="size-6"
              decoding="async"
              height={24}
              src="/logo-nav.png"
              width={24}
            />
          </span>
          <button
            className="flex min-h-11 min-w-0 flex-1 flex-col justify-center text-left outline-none"
            onClick={handleJoinClick}
            type="button"
          >
            <span className="line-clamp-2 max-w-full break-words text-sm text-text-secondary leading-snug transition-colors duration-150 ease-standard hover:text-text-primary sm:text-base">
              {t("guest.composer.title")}
            </span>
            <Caption className="hidden truncate sm:block">
              {t("guest.composer.description")}
            </Caption>
          </button>
          <Button
            className="min-h-11 shrink-0 sm:min-h-9"
            onClick={handleLoginClick}
            outline
            size="sm"
            type="button"
          >
            {t("guest.join.login")}
          </Button>
          <Button
            className="min-h-11 shrink-0 sm:min-h-9"
            onClick={handleJoinClick}
            size="sm"
            type="button"
          >
            {t("guest.composer.cta")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "border-border-default border-b bg-surface-raised",
        FEED_POST_FRAME_PADDING_CLASS,
        "pt-4 pb-3"
      )}
      data-prefetch-composer=""
      ref={promptRef}
    >
      {/* Photo and text in the same two columns as every post below. */}
      <div className="flex items-center gap-x-3">
        <AvatarImage
          alt={t("shared.avatarAlt")}
          className="size-9 shrink-0 rounded-avatar border border-border-default bg-surface-inset md:size-11"
          height={44}
          src={getAvatar(currentAccount)}
          width={44}
        />
        <button
          aria-label={placeholder}
          className="flex min-h-11 w-full cursor-text items-center text-left text-base text-text-secondary leading-none outline-none transition-colors duration-150 ease-standard hover:text-text-primary focus-visible:text-text-primary"
          onClick={() => handleOpenComposer()}
          type="button"
        >
          {placeholder}
        </button>
      </div>
      <div className="mt-1 flex min-w-0 items-center py-1.5">
        <div
          aria-label={t("home.composer.toolbarAria")}
          className={cn(
            composerToolbarRowClassName,
            "ml-0 pl-0 sm:pl-10 md:pl-12"
          )}
          role="toolbar"
        >
          {PROMPT_TOOLS.slice(0, 3).map(
            ({ icon: Icon, labelKey, tool, tooltipKey }) => (
              <Tooltip
                content={t(tooltipKey)}
                key={labelKey}
                placement="top"
                withDelay
              >
                <button
                  aria-label={t(labelKey)}
                  className={PROMPT_TOOL_CLASS}
                  onClick={(event) => handleToolClick(event, tool)}
                  onFocus={
                    tool === "stock" ? prefetchStockPickerCatalog : undefined
                  }
                  onPointerEnter={
                    tool === "stock" ? prefetchStockPickerCatalog : undefined
                  }
                  type="button"
                >
                  <Icon aria-hidden className="size-icon-lg" />
                </button>
              </Tooltip>
            )
          )}
          <div aria-hidden className={composerToolbarDividerClassName} />
          {PROMPT_TOOLS.slice(3).map(
            ({ icon: Icon, labelKey, tool, tooltipKey }) => (
              <Tooltip
                content={t(tooltipKey)}
                key={labelKey}
                placement="top"
                withDelay
              >
                <button
                  aria-label={t(labelKey)}
                  className={PROMPT_TOOL_CLASS}
                  onClick={(event) => handleToolClick(event, tool)}
                  onFocus={
                    tool === "stock" ? prefetchStockPickerCatalog : undefined
                  }
                  onPointerEnter={
                    tool === "stock" ? prefetchStockPickerCatalog : undefined
                  }
                  type="button"
                >
                  <Icon aria-hidden className="size-icon-lg" />
                </button>
              </Tooltip>
            )
          )}
        </div>
        <div className={cn(composerToolbarSubmitClassName, "before:hidden")}>
          <Button
            className="min-h-10 min-w-[5rem] justify-center sm:min-w-[5.5rem]"
            onClick={() => handleOpenComposer()}
            outline
            type="button"
          >
            {t("home.composer.post")}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default memo(HomeComposePrompt);
