import Tabs, { type TabsProps } from "@/components/Shared/UI/Tabs";

const TabsStretchGrid = (
  props: Omit<TabsProps, "layout" | "showScrollFade">
) => <Tabs layout="stretch" {...props} />;

export default TabsStretchGrid;
