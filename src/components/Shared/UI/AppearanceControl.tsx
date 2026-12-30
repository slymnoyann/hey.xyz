import { CheckIcon } from "@heroicons/react/24/solid";
import { memo } from "react";
import SettingsMotionGlyph from "@/components/Settings/SettingsMotionGlyph";
import type { SettingsIconKey } from "@/components/Settings/settingsIconMotions";
import AnimatedIcon, {
  useNavIconPlayback
} from "@/components/Shared/Navbar/AnimatedIcon";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { SEGMENTED_TRACK_CLASS } from "@/helpers/surfaceLayers";
import type { ThemePreference } from "@/helpers/themePreference";
import { useLocale } from "@/hooks/useLocale";
import { useTheme } from "@/hooks/useTheme";
import type { TranslationKey } from "@/i18n/createTranslator";

interface AppearanceOption {
  iconKey: SettingsIconKey;
  id: ThemePreference;
  labelKey: TranslationKey;
}

const APPEARANCE_OPTIONS: AppearanceOption[] = [
  {
    iconKey: "theme-light",
    id: "light",
    labelKey: "settings.appearanceLight"
  },
  { iconKey: "theme-dark", id: "dark", labelKey: "settings.appearanceDark" },
  {
    iconKey: "system",
    id: "system",
    labelKey: "settings.appearanceAutomatic"
  }
];

const AppearanceOptionButton = ({
  compact,
  isSelected,
  onSelect,
  option,
  withIcons
}: {
  compact: boolean;
  isSelected: boolean;
  onSelect: (id: ThemePreference) => void;
  option: AppearanceOption;
  withIcons: boolean;
}) => {
  const { t } = useLocale();
  const { iconRef, playFromFocus, playFromPointer } = useNavIconPlayback(false);

  return (
    <button
      aria-label={t(option.labelKey)}
      aria-pressed={isSelected}
      className={cn(
        "flex min-h-11 w-full items-center justify-between text-left text-text-primary",
        "transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover",
        withIcons || !compact ? "px-5" : "rounded-none px-2.5 py-2"
      )}
      onClick={() => onSelect(option.id)}
      onFocus={withIcons ? playFromFocus : undefined}
      onPointerEnter={withIcons ? playFromPointer : undefined}
      type="button"
    >
      <span className="flex min-w-0 flex-1 items-center gap-3">
        {withIcons ? (
          <AnimatedIcon name={option.iconKey} ref={iconRef}>
            <SettingsMotionGlyph
              className="size-5 shrink-0 text-text-secondary"
              iconKey={option.iconKey}
            />
          </AnimatedIcon>
        ) : null}
        <span className={isSelected ? "font-semibold" : undefined}>
          {t(option.labelKey)}
        </span>
      </span>
      {isSelected ? (
        <CheckIcon
          aria-hidden
          className="size-icon-lg shrink-0 text-brand-500"
        />
      ) : null}
    </button>
  );
};

interface AppearanceControlProps {
  className?: string;
  compact?: boolean;
  variant?: "list" | "segmented";
  withIcons?: boolean;
}

const AppearanceControl = ({
  className,
  compact = false,
  variant = "list",
  withIcons = false
}: AppearanceControlProps) => {
  const { t } = useLocale();
  const { preference, setPreference } = useTheme();

  const handleSelect = (id: ThemePreference) => {
    hapticSelection();
    umami.track("switch_theme", { theme: id });
    setPreference(id);
  };

  if (variant === "segmented") {
    return (
      <fieldset
        className={cn(
          SEGMENTED_TRACK_CLASS,
          "mx-0 flex items-center gap-0.5 p-1",
          className
        )}
      >
        <legend className="sr-only">{t("settings.appearance")}</legend>
        {APPEARANCE_OPTIONS.map((option) => {
          const isSelected = preference === option.id;
          const label = t(option.labelKey);

          return (
            <button
              aria-label={label}
              aria-pressed={isSelected}
              className={cn(
                FOCUS_RING_CLASS,
                "flex min-h-9 flex-auto items-center justify-center gap-1 whitespace-nowrap rounded-well px-2 text-xs transition-colors duration-150 ease-standard",
                isSelected
                  ? "bg-surface-raised font-semibold text-text-primary shadow-card"
                  : "font-medium text-text-secondary hover:text-text-primary"
              )}
              key={option.id}
              onClick={() => handleSelect(option.id)}
              type="button"
            >
              <SettingsMotionGlyph
                className={cn(
                  "size-icon-xs shrink-0",
                  isSelected ? "text-brand-text" : "text-text-secondary"
                )}
                iconKey={option.iconKey}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </fieldset>
    );
  }

  return (
    <div className={cn("divide-y divide-border-default", className)}>
      {APPEARANCE_OPTIONS.map((option) => (
        <AppearanceOptionButton
          compact={compact}
          isSelected={preference === option.id}
          key={option.id}
          onSelect={handleSelect}
          option={option}
          withIcons={withIcons}
        />
      ))}
    </div>
  );
};

export default memo(AppearanceControl);
