import { memo } from "react";
import Tabs from "@/components/Shared/UI/Tabs";
import {
  ACCOUNT_ANALYTICS_RANGES,
  type AccountAnalyticsRangeKey
} from "@/data/postAnalytics";
import cn from "@/helpers/cn";
import { SEGMENTED_TRACK_CLASS } from "@/helpers/surfaceLayers";
import type { AccountAnalyticsPageContent } from "@/i18n/locales/pages/accountAnalytics";

interface AnalyticsRangeTabsProps {
  active: AccountAnalyticsRangeKey;
  content: AccountAnalyticsPageContent["range"];
  onChange: (rangeKey: string) => void;
}

const AnalyticsRangeTabs = ({
  active,
  content,
  onChange
}: AnalyticsRangeTabsProps) => (
  <Tabs
    active={active}
    activeVariant="pill"
    ariaLabel={content.label}
    className={cn(
      // Tabs ends with `mb-0`, which cancels the page's `space-y-4` rhythm and
      // left the range bar flush against the stat cards. Re-state the gap.
      "mb-6",
      cn("!min-h-9 md:!min-h-10 gap-0", SEGMENTED_TRACK_CLASS),
      "[&_[role=tab]]:!min-h-9 md:[&_[role=tab]]:!min-h-10 [&_[role=tab]]:overflow-visible [&_[role=tab]]:rounded-control [&_[role=tab]]:px-2.5 [&_[role=tab]]:py-1 sm:[&_[role=tab]]:px-3",
      "[&_[role=tab]:not([aria-selected=true])]:text-text-secondary",
      "duration-150 ease-standard hover:text-text-primary [&_[role=tab]:not([aria-selected=true])]:transition-colors",
      "[&_[role=tab][aria-selected=true]]:font-semibold",
      "[&_[role=tab][aria-selected=true]]:text-brand-700",
      "dark:[&_[role=tab][aria-selected=true]]:text-brand-400",
      "[&_[role=tab][aria-selected=true]>div:first-child]:rounded-control",
      "[&_[role=tab][aria-selected=true]>div:first-child]:bg-surface-raised",
      "[&_[role=tab][aria-selected=true]>div:first-child]:shadow-card",
      "[&_[role=tab][aria-selected=true]>div:first-child]:ring-1",
      "[&_[role=tab][aria-selected=true]>div:first-child]:ring-border-default",
      "dark:[&_[role=tab][aria-selected=true]>div:first-child]:bg-surface-inset",
      "dark:[&_[role=tab][aria-selected=true]>div:first-child]:ring-white/[0.12]",
      "dark:[&_[role=tab][aria-selected=true]>div:first-child]:shadow-none"
    )}
    layout="stretch"
    layoutId="account_analytics_range"
    setActive={onChange}
    size="base"
    tabs={ACCOUNT_ANALYTICS_RANGES.map((range) => ({
      name: content.options[range.key],
      type: range.key
    }))}
  />
);

export default memo(AnalyticsRangeTabs);
