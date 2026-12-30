import type { ComponentProps } from "react";
import { memo } from "react";
import PageLayout from "@/components/Shared/PageLayout";
import { feedPageLayoutProps } from "@/helpers/designSystem";

type PageLayoutFeedProps = Omit<
  ComponentProps<typeof PageLayout>,
  "compactSpacing" | "hideMobileMenuTrigger" | "zeroTopMargin"
>;

const PageLayoutFeed = ({
  enableEnterAnimation,
  ...props
}: PageLayoutFeedProps) => (
  <PageLayout
    {...feedPageLayoutProps}
    {...props}
    clearSsrPrerender={false}
    enableEnterAnimation={enableEnterAnimation}
  />
);

export default memo(PageLayoutFeed);
