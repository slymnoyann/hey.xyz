import { Cog6ToothIcon } from "@heroicons/react/24/outline";
import { memo } from "react";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";

interface SettingsProps {
  className?: string;
}

const Settings = ({ className = "" }: SettingsProps) => {
  const { t } = useLocale();

  return (
    <div
      className={cn(
        "flex w-full items-center space-x-1.5 text-sm text-text-primary",
        className
      )}
    >
      <Cog6ToothIcon className="size-icon-sm" />
      <div>{t("navbar.settings")}</div>
    </div>
  );
};

export default memo(Settings);
