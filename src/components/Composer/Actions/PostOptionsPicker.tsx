import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import {
  AdjustmentsHorizontalIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  ShieldCheckIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import ContentWarningSettings from "@/components/Composer/Actions/ContentWarningSettings";
import OnchainGmPicker from "@/components/Composer/Actions/OnchainGmPicker";
import RulesSettings from "@/components/Composer/Actions/RulesSettings";
import SpecialMetadataPicker from "@/components/Composer/Actions/SpecialMetadataPicker";
import {
  composerToolbarActionActiveClassName,
  composerToolbarActionClassName,
  composerToolbarBadgeClassName
} from "@/components/Composer/composerToolbarStyles";
import { useComposerContext } from "@/components/Composer/useComposerContext";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { ONCHAIN_GM_NETWORKS } from "@/data/onchainGm";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { ContentWarning } from "@/indexer/generated";
import { usePostContentWarningStore } from "@/store/non-persisted/post/usePostContentWarningStore";
import { usePostRulesStore } from "@/store/non-persisted/post/usePostRulesStore";
import {
  type PostSpecialMetadataKind,
  usePostSpecialMetadataStore
} from "@/store/non-persisted/post/usePostSpecialMetadataStore";

type PostOptionsPanel = "contentWarning" | "onchainGm" | "rules" | "special";

type ContentWarningLabelKey =
  | "home.composer.contentWarning.nsfw"
  | "home.composer.contentWarning.sensitive"
  | "home.composer.contentWarning.spoiler";

const CONTENT_WARNING_LABEL_KEYS: Record<
  ContentWarning,
  ContentWarningLabelKey
> = {
  [ContentWarning.Nsfw]: "home.composer.contentWarning.nsfw",
  [ContentWarning.Sensitive]: "home.composer.contentWarning.sensitive",
  [ContentWarning.Spoiler]: "home.composer.contentWarning.spoiler"
};

type SpecialKindLabelKey =
  | "home.composer.special.article"
  | "home.composer.special.embed"
  | "home.composer.special.mint"
  | "home.composer.special.transaction";

const SPECIAL_KIND_LABEL_KEYS: Record<
  PostSpecialMetadataKind,
  SpecialKindLabelKey
> = {
  article: "home.composer.special.article",
  embed: "home.composer.special.embed",
  mint: "home.composer.special.mint",
  transaction: "home.composer.special.transaction"
};

const MENU_ITEM_CLASS_NAME = ({ focus }: { focus: boolean }) =>
  cn(
    "menu-item !m-0 flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-control px-2.5 text-left",
    focus && "dropdown-active"
  );

interface MenuItemBodyProps {
  active?: boolean;
  hint?: string;
  icon: ReactNode;
  label: string;
}

const MenuItemBody = ({
  active = false,
  hint,
  icon,
  label
}: MenuItemBodyProps) => (
  <>
    <span className="flex size-4 shrink-0 items-center justify-center">
      {icon}
    </span>
    <span className="min-w-0 flex-1">
      <span className="flex items-center gap-1.5">
        <span className="truncate">{label}</span>
        {active ? (
          <span className="size-1.5 shrink-0 rounded-full bg-brand-500" />
        ) : null}
      </span>
      {hint ? (
        <span className="mt-0.5 block truncate text-text-secondary text-xs">
          {hint}
        </span>
      ) : null}
    </span>
  </>
);

interface PostOptionsPickerProps {
  autoOpen?: boolean;
  onAutoOpenHandled?: () => void;
  showOnchainGm: boolean;
  showRules: boolean;
  showSpecialMetadata: boolean;
}

/**
 * Rules, content warning, special post type and on-chain GM share one toolbar
 * slot with an active count badge on the trigger and removable summary chips
 * in ComposerPreviews.
 */
const PostOptionsPicker = ({
  autoOpen = false,
  onAutoOpenHandled,
  showOnchainGm,
  showRules,
  showSpecialMetadata
}: PostOptionsPickerProps) => {
  const { t } = useLocale();
  const { state } = useComposerContext();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [openPanel, setOpenPanel] = useState<PostOptionsPanel | null>(null);
  const { contentWarning } = usePostContentWarningStore();
  const { rules } = usePostRulesStore();
  const { clearSpecialMetadata, kind } = usePostSpecialMetadataStore();

  useEffect(() => {
    if (!autoOpen) {
      return;
    }

    onAutoOpenHandled?.();
    window.requestAnimationFrame(() => {
      triggerRef.current?.click();
    });
  }, [autoOpen, onAutoOpenHandled]);

  const contentWarningLabel = contentWarning
    ? t(CONTENT_WARNING_LABEL_KEYS[contentWarning])
    : t("home.composer.contentWarning.toolbar");
  const specialLabel = kind
    ? t(SPECIAL_KIND_LABEL_KEYS[kind])
    : t("home.composer.special.toolbar");
  const onchainGmCommand = state.onchainGmCommand;
  const onchainGmNetworkName = onchainGmCommand
    ? ONCHAIN_GM_NETWORKS[onchainGmCommand.networkId]?.name
    : undefined;
  const isContentWarningActive = Boolean(contentWarning);
  const isOnchainGmActive = Boolean(onchainGmCommand);
  const activeCount =
    Number(isContentWarningActive) +
    Number(Boolean(kind)) +
    Number(Boolean(rules)) +
    Number(isOnchainGmActive);

  const closePanel = () => setOpenPanel(null);

  const handleOpenPanel = (panel: PostOptionsPanel) => {
    hapticSelection();
    setOpenPanel(panel);
  };

  const handleClearSpecialMetadata = () => {
    hapticSelection();
    clearSpecialMetadata();
  };

  return (
    <>
      <Menu
        as="div"
        className="relative inline-flex items-center"
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      >
        {({ open }) => (
          <>
            <Tooltip
              content={t("home.composer.postOptions.toolbar")}
              placement="top"
              withDelay
            >
              <MenuButton
                aria-label={t("home.composer.postOptions.toolbar")}
                className={cn(
                  composerToolbarActionClassName,
                  (activeCount > 0 || open) &&
                    composerToolbarActionActiveClassName
                )}
                ref={triggerRef}
              >
                <AdjustmentsHorizontalIcon className="size-icon-lg" />
                {activeCount > 0 ? (
                  <span aria-hidden className={composerToolbarBadgeClassName}>
                    {activeCount}
                  </span>
                ) : null}
              </MenuButton>
            </Tooltip>
            <MenuItems
              anchor="bottom start"
              className={cn(
                "z-menu mt-1 w-52 min-w-52 overflow-hidden p-1 text-sm focus:outline-hidden data-closed:scale-100 data-open:scale-100",
                SURFACE_FLOAT_DROPDOWN_CLASS
              )}
              transition
            >
              {showRules ? (
                <MenuItem
                  as="button"
                  className={MENU_ITEM_CLASS_NAME}
                  onClick={() => handleOpenPanel("rules")}
                  type="button"
                >
                  <MenuItemBody
                    active={Boolean(rules)}
                    icon={<ShieldCheckIcon className="size-icon-sm" />}
                    label={t("home.composer.rules.toolbar")}
                  />
                </MenuItem>
              ) : null}
              <MenuItem
                as="button"
                className={MENU_ITEM_CLASS_NAME}
                onClick={() => handleOpenPanel("contentWarning")}
                type="button"
              >
                <MenuItemBody
                  active={isContentWarningActive}
                  icon={<ExclamationTriangleIcon className="size-icon-sm" />}
                  label={contentWarningLabel}
                />
              </MenuItem>
              {showSpecialMetadata ? (
                <MenuItem
                  as="button"
                  className={MENU_ITEM_CLASS_NAME}
                  onClick={() => handleOpenPanel("special")}
                  type="button"
                >
                  <MenuItemBody
                    active={Boolean(kind)}
                    hint={kind ? specialLabel : undefined}
                    icon={<DocumentTextIcon className="size-icon-sm" />}
                    label={t("home.composer.special.toolbar")}
                  />
                </MenuItem>
              ) : null}
              {showOnchainGm ? (
                <MenuItem
                  as="button"
                  className={MENU_ITEM_CLASS_NAME}
                  onClick={() => handleOpenPanel("onchainGm")}
                  type="button"
                >
                  <MenuItemBody
                    active={isOnchainGmActive}
                    hint={onchainGmNetworkName}
                    icon={
                      <span className="font-semibold text-xs leading-none">
                        GM
                      </span>
                    }
                    label={t("home.composer.onchainGm.menuLabel")}
                  />
                </MenuItem>
              ) : null}
              {kind ? (
                <MenuItem
                  as="button"
                  className={MENU_ITEM_CLASS_NAME}
                  onClick={handleClearSpecialMetadata}
                  type="button"
                >
                  <MenuItemBody
                    icon={<XMarkIcon className="size-icon-sm" />}
                    label={t("home.composer.special.clear")}
                  />
                </MenuItem>
              ) : null}
            </MenuItems>
          </>
        )}
      </Menu>
      <RulesSettings onClose={closePanel} show={openPanel === "rules"} />
      <ContentWarningSettings
        onClose={closePanel}
        show={openPanel === "contentWarning"}
      />
      <SpecialMetadataPicker
        onClose={closePanel}
        show={openPanel === "special"}
      />
      <OnchainGmPicker onClose={closePanel} show={openPanel === "onchainGm"} />
    </>
  );
};

export default PostOptionsPicker;
