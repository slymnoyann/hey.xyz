import AppearanceControl from "@/components/Shared/UI/AppearanceControl";
import cn from "@/helpers/cn";

interface ThemeSwitchProps {
  className?: string;
}

const ThemeSwitch = ({ className = "" }: ThemeSwitchProps) => (
  <AppearanceControl className={cn("w-full", className)} variant="segmented" />
);

export default ThemeSwitch;
