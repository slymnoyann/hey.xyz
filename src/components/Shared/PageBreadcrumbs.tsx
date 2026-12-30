import { memo } from "react";
import { Link } from "react-router";
import { buildBreadcrumbLinkLabel } from "@/helpers/accessibleLinkLabels";
import { useLocale } from "@/hooks/useLocale";

export interface PageBreadcrumbItem {
  current?: boolean;
  name: string;
  path: string;
}

interface PageBreadcrumbsProps {
  items: PageBreadcrumbItem[];
}

const PageBreadcrumbs = ({ items }: PageBreadcrumbsProps) => {
  const { t } = useLocale();

  if (items.length < 2) {
    return null;
  }

  return (
    <nav aria-label={t("common.accessibility.breadcrumb")} className="sr-only">
      <ol>
        {items.map((item, index) => {
          const isLast = index === items.length - 1 || item.current;
          // The trail root is the site name, which can repeat a profile whose
          // display name is also "Hey". Naming the destination keeps a link
          // list ("Hey", "Hey") from pointing at two different pages.
          const label = buildBreadcrumbLinkLabel(
            index,
            item.name,
            t("navbar.home")
          );

          return (
            <li key={`${item.path}-${item.name}`}>
              {isLast ? (
                <span aria-current="page">{item.name}</span>
              ) : (
                <Link aria-label={label} to={item.path}>
                  {item.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default memo(PageBreadcrumbs);
