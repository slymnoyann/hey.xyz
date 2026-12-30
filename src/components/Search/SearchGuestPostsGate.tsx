import { ChatBubbleBottomCenterTextIcon } from "@heroicons/react/24/outline";
import LoginButton from "@/components/Shared/LoginButton";
import SignupButton from "@/components/Shared/Navbar/SignupButton";
import { useLocale } from "@/hooks/useLocale";

/** Posts are searched by members only; the topic above the list is open. */
const SearchGuestPostsGate = () => {
  const { t } = useLocale();

  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span
        aria-hidden
        className="flex size-14 items-center justify-center rounded-full bg-surface-inset text-text-secondary"
      >
        <ChatBubbleBottomCenterTextIcon className="size-icon-xl" />
      </span>
      <p className="mt-4 font-bold text-lg text-text-primary tracking-tight">
        {t("search.guestPosts.title")}
      </p>
      <p className="mt-1 max-w-sm text-pretty text-base text-text-secondary leading-snug">
        {t("search.guestPosts.message")}
      </p>
      <div className="mt-5 flex w-full max-w-xs gap-2">
        <SignupButton
          className="min-h-11 min-w-0 flex-1"
          surface="search_gate"
        />
        <LoginButton
          className="min-h-11 min-w-0 flex-1"
          outline
          showIcon={false}
          surface="search_gate"
        />
      </div>
    </div>
  );
};

export default SearchGuestPostsGate;
