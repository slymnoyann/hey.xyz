import Tabs, { type TabsProps } from "@/components/Shared/UI/Tabs";

const TabsFeedHeader = ({
  layout = "stretch",
  ...props
}: Omit<TabsProps, "activeVariant">) => (
  <Tabs activeVariant="brand-underline" layout={layout} {...props} />
);

export default TabsFeedHeader;
