import {
  CheckBadgeIcon,
  ScaleIcon,
  ShieldCheckIcon,
  UserGroupIcon
} from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

const FACTS: {
  body: TranslationKey;
  Icon: typeof CheckBadgeIcon;
  title: TranslationKey;
}[] = [
  {
    body: "lifi.factFeeBody",
    Icon: CheckBadgeIcon,
    title: "lifi.factFeeTitle"
  },
  {
    body: "lifi.factPriceBody",
    Icon: ScaleIcon,
    title: "lifi.factPriceTitle"
  },
  {
    body: "lifi.factFriendBody",
    Icon: UserGroupIcon,
    title: "lifi.factFriendTitle"
  },
  {
    body: "lifi.factWalletBody",
    Icon: ShieldCheckIcon,
    title: "lifi.factWalletTitle"
  }
];

/** What someone asks before sending money through a new page. */
const BridgeFacts = () => {
  const { t } = useLocale();

  return (
    <section
      aria-label={t("lifi.howItWorks")}
      className={cn(SURFACE_CARD_CLASS, "p-4 sm:p-5")}
      id="bridge-how-it-works"
    >
      <ul className="space-y-4">
        {FACTS.map(({ body, Icon, title }) => (
          <li className="flex gap-3" key={title}>
            <span
              aria-hidden
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-brand-text"
            >
              <Icon className="size-icon-lg" />
            </span>
            <div className="min-w-0">
              <h2 className="font-semibold text-sm text-text-primary">
                {t(title)}
              </h2>
              <p className="text-pretty text-sm text-text-secondary">
                {t(body)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default BridgeFacts;
