import SettingsMotionGlyph from "@/components/Settings/SettingsMotionGlyph";
import AnimatedIcon, {
  useNavIconPlayback
} from "@/components/Shared/Navbar/AnimatedIcon";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import { markLoggedOutNotice } from "@/helpers/loggedOutNotice";
import reloadAllTabs from "@/helpers/reloadAllTabs";
import { useLocale } from "@/hooks/useLocale";
import { signOut } from "@/store/persisted/useAuthStore";

interface LogoutProps {
  className?: string;
  onClick?: () => void;
}

const Logout = ({ className = "", onClick }: LogoutProps) => {
  const { t } = useLocale();
  const { iconRef, playFromFocus, playFromPointer } = useNavIconPlayback(false);

  const handleLogout = async () => {
    try {
      umami.track("logout");
      signOut();
      // The page reloads, so the confirmation has to survive it.
      markLoggedOutNotice();
      reloadAllTabs();
    } catch (error) {
      errorToast(error);
    }
  };

  return (
    <button
      className={cn(
        "flex min-h-10 w-full items-center gap-2.5 px-3 py-2 text-left font-medium text-danger-text text-sm",
        className
      )}
      onClick={async () => {
        await handleLogout();
        onClick?.();
      }}
      onFocus={playFromFocus}
      onPointerEnter={playFromPointer}
      type="button"
    >
      <AnimatedIcon name="logout" ref={iconRef}>
        <SettingsMotionGlyph
          className="size-icon-sm shrink-0 text-current"
          iconKey="logout"
        />
      </AnimatedIcon>
      <span className="truncate">{t("navbar.logout")}</span>
    </button>
  );
};

export default Logout;
