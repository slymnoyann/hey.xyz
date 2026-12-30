import { Link } from "react-router";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

const currentYear = new Date().getFullYear();

const links: { href: string; labelKey: TranslationKey }[] = [
  { href: "/terms", labelKey: "footer.terms" },
  { href: "/privacy", labelKey: "footer.privacy" },
  { href: "/how-it-works", labelKey: "footer.howItWorks" },
  { href: "/developer", labelKey: "footer.developer" },
  { href: "/social-payment", labelKey: "footer.socialPayment" },
  { href: "/referral", labelKey: "footer.referral" },
  { href: "/guidelines", labelKey: "footer.guidelines" },
  { href: "/embed", labelKey: "footer.embed" },
  { href: "/u/hey", labelKey: "footer.hey" },
  { href: "/support", labelKey: "footer.support" }
];

const Footer = () => {
  const { t } = useLocale();

  return (
    <footer className="px-4 pb-6 text-text-tertiary text-xs">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        {links.map(({ href, labelKey }) => (
          <Link
            className="outline-none transition-colors duration-150 ease-standard hover:text-text-secondary hover:underline focus-visible:underline"
            key={href}
            rel="noreferrer noopener"
            target={href.startsWith("http") ? "_blank" : undefined}
            to={href}
          >
            {t(labelKey)}
          </Link>
        ))}
      </div>
      <p className="mt-2 font-medium text-text-tertiary/80">
        &copy; {currentYear} Hey.xyz
      </p>
    </footer>
  );
};

export default Footer;
